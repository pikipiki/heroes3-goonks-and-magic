import assert from 'node:assert/strict'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { silenceTestAudio } from '../../work/browser-tests/silent-audio.mjs'
import { visualExitCode } from './visual-changes.mjs'
import { compareStorybookPixels } from './storybook-pixels.mjs'
import { launchForCapture } from '../../work/browser-tests/stable-capture.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const requireGame = createRequire(join(root, 'package.json'))
const { chromium, webkit } = requireGame('playwright-core')
const origin = 'http://localhost'
const styles = [
  'mobile',
  'h3-theme',
  'mobile-upgrade',
  'progression',
  'mobile-review',
  'mobile-refinement',
  'mobile-followup',
  'mobile-compact',
]
const sizes = [
  { width: 360, height: 640 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const reasons = [
  'ready',
  'insufficientResources',
  'pending',
  'noTown',
  'wrongTown',
  'requiredBuilding',
  'noEvolution',
]

const fixture = `<!doctype html><html class="goonk-mobile">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  ${styles.map((name) => `<link rel="stylesheet" href="/web/${name}.css">`).join('')}
  <style>#mobile-app {position:fixed;inset:0;container:goonk-viewport / size}</style>
  <div id="mobile-app" data-mode="town" data-sheet="army">
    <main class="mobile-sheet">
      <header class="sheet-head"><h2>Organize armies</h2></header>
      <div class="sheet-body"></div>
    </main>
  </div>
  <script type="module">
    import { renderArmyPanel } from '/web/army-panel.mjs'
    import { createArmyUpgrades } from '/web/army-upgrades.mjs'
    const root = document.querySelector('#mobile-app')
    const state = {mode: 'town', turn: true, resources: [0, 0, 0, 0, 0, 0, 1000]}
    const commands = []
    const upgrades = createArmyUpgrades({
      root,
      command: (...parameters) => commands.push(parameters),
    })
    upgrades.update(state)
    renderArmyPanel({
      body: document.querySelector('.sheet-body'),
      armies: [
        {id: 1, name: 'Garrison', slots: [{id: 1, name: 'Paingpaing', count: 5}]},
        {id: 2, name: 'Visitor', slots: [{id: 1, name: 'Paingpaing', count: 3}]},
      ],
      showVisitorPlaceholder: true,
      onBack() {},
      onTransferAll() {},
      onUpgradeAll: (armyId) => upgrades.show(armyId),
    })
    window.quoteFixture = {
      commands,
      reset() {
        commands.length = 0
      },
      reply(reason) {
        const hasUnits = ['ready', 'insufficientResources', 'pending'].includes(reason)
        const response = {
          armyId: 1, hash: 60, status: 'ready',
          units: hasUnits
            ? [{fromName: 'Paingpaing', name: 'Paingpaing Emperor', count: 5}]
            : [],
          cost: [0, 0, 0, 0, 0, 0, reason === 'insufficientResources' ? 1300 : 300],
          unavailableReason: reason,
        }
        upgrades.update({...state, armyUpgradeQuote: response})
      },
      finish() {
        for (const status of ['running', 'done'])
          upgrades.update({...state, armyUpgradeOperation: {armyId: 1, hash: 60, status}})
      },
    }
  </script>
</html>`

async function serveFixture(page, source) {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/army-test')
      return route.fulfill({ contentType: 'text/html', body: fixture })
    if (!url.pathname.startsWith('/web/')) return route.abort()
    try {
      const path = findBrowserModuleFile(source, url.pathname.slice(1))

      return await route.fulfill({ path })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      return route.fulfill({ status: 404 })
    }
  })
}

async function captureQuote(page, reason, viewport, verifyUnmount) {
  await page.evaluate(() => window.quoteFixture.reset())
  const opener = page
    .locator('.army-roster')
    .filter({ has: page.locator('[data-army="1"]') })
    .locator('.army-upgrade-all')
  await opener.focus()
  await opener.click()
  const dialog = page.locator('.army-upgrades-page')
  const cancel = page
    .locator(
      '.army-upgrades-page .ui-header-close-control:visible, [data-army-upgrade-cancel]:visible',
    )
    .first()
  const confirm = page.locator('[data-army-upgrade-confirm]')
  const commands = [[121, 1]]
  await dialog.waitFor()
  await page.evaluate((value) => window.quoteFixture.reply(value), reason)
  await cancel.waitFor()
  if (reason === 'ready' || reason === 'pending') {
    assert(await confirm.isEnabled())
  } else if (reason === 'insufficientResources') {
    assert(await confirm.isDisabled())
    assert.match(
      await dialog.getByRole('status').textContent(),
      /Not enough resources|Ressources insuffisantes/,
    )
  } else {
    assert.equal(await confirm.count(), 0)
  }
  if (reason === 'pending') {
    await confirm.press('Enter')
    commands.push([122, 1, 60])
    assert(await confirm.isDisabled())
    assert(await page.locator('[data-army-upgrade-cancel]').isDisabled())
    assert.match(
      await dialog.getByRole('status').textContent(),
      /Upgrading|Amélioration en cours/,
    )
  }
  await page.mouse.move(0, 0)
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((complete) =>
      requestAnimationFrame(() => requestAnimationFrame(complete)),
    )
  })
  const bounds = await cancel.boundingBox()
  assert(
    bounds && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height + 1,
    `Close control for ${reason} falls outside the viewport: ${JSON.stringify(bounds)}`,
  )
  const capture = await page.screenshot({
    animations: 'disabled',
    caret: 'hide',
  })
  if (reason === 'ready') {
    await confirm.press('Enter')
    commands.push([122, 1, 60])
  }
  if (reason === 'ready' || reason === 'pending') {
    await page.evaluate(() => window.quoteFixture.finish())
  } else {
    await cancel.click()
  }
  assert.deepEqual(
    await page.evaluate(() => window.quoteFixture.commands),
    commands,
  )
  await dialog.waitFor({ state: verifyUnmount ? 'detached' : 'hidden' })
  if (verifyUnmount)
    assert(await opener.evaluate((node) => document.activeElement === node))
  return capture
}

async function captureSurface(
  browser,
  source,
  viewport,
  language,
  reason,
  verifyUnmount,
) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    await silenceTestAudio(page)
    await page.addInitScript(
      (locale) => localStorage.setItem('heroes-goonk.language', locale),
      language,
    )
    await serveFixture(page, source)
    await page.goto(`${origin}/army-test`)
    await page.waitForFunction(() => window.quoteFixture)
    const capture = await captureQuote(page, reason, viewport, verifyUnmount)
    assert.deepEqual(errors, [])
    return capture
  } finally {
    await page.close()
  }
}

async function compareSurface(browser, reference, output, scenario) {
  const { browserName, language, viewport } = scenario
  const results = []
  for (const reason of reasons) {
    const name = `${browserName}-${language}-${viewport.width}x${viewport.height}-${reason}`
    const expected = await captureSurface(
      browser,
      reference,
      viewport,
      language,
      reason,
      false,
    )
    const actual = await captureSurface(
      browser,
      root,
      viewport,
      language,
      reason,
      true,
    )
    const { changedPixels, diff } = compareStorybookPixels(expected, actual)
    await writeFile(join(output, `${name}-expected.png`), expected)
    await writeFile(join(output, `${name}-actual.png`), actual)
    const diffFile = join(output, `${name}-diff.png`)
    if (changedPixels) await writeFile(diffFile, PNG.sync.write(diff))
    else await rm(diffFile, { force: true })
    results.push({ name, changedPixels })
  }
  return results
}

const [referenceRoot, outputRoot] = process.argv.slice(2)
if (!referenceRoot || !outputRoot)
  throw new Error(
    'Usage: compare-army-upgrade-quotes.mjs <reference checkout> <output>',
  )
const reference = resolve(referenceRoot)
const output = resolve(outputRoot)
await mkdir(output, { recursive: true })
const comparisons = []
for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  for (const language of ['fr', 'en']) {
    for (const viewport of sizes) {
      const browser = await launchForCapture(engine)
      try {
        comparisons.push(
          ...(await compareSurface(browser, reference, output, {
            browserName,
            language,
            viewport,
          })),
        )
      } catch (error) {
        throw new Error(
          `Army quote capture failed (${browserName}, ${language}, ${viewport.width}x${viewport.height}).`,
          { cause: error },
        )
      } finally {
        await browser.close()
      }
    }
  }
}
const differences = comparisons.filter((result) => result.changedPixels)
await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify({ comparisons, differences }, null, 2) + '\n',
)
console.log(
  `${comparisons.length} army upgrade quote comparisons, ${differences.length} differences.`,
)
if (differences.length) {
  console.error(differences)
  process.exitCode = visualExitCode('army-quotes', differences.length)
}
