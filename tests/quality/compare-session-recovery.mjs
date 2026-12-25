import assert from 'node:assert/strict'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { silenceTestAudio } from '../../work/browser-tests/silent-audio.mjs'
import { matrixViewports } from '../../work/browser-tests/material-screen-cases.mjs'
import { visualExitCode } from './visual-changes.mjs'
import { compareStorybookPixels } from './storybook-pixels.mjs'
import { launchForCapture } from '../../work/browser-tests/stable-capture.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const requireGame = createRequire(join(root, 'package.json'))
const { chromium, webkit } = requireGame('playwright-core')
const viewports = [
  ...matrixViewports.phone.filter(({ width }) => [360, 716].includes(width)),
  ...matrixViewports.tablet,
]
const phases = [
  'opening',
  'ready',
  'starting',
  'failed',
  'returning',
  'custom-opening',
]
const origin = 'http://localhost'
const fixture = `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/web/loading.css">
<link rel="stylesheet" href="/web/h3-theme.css">
<link rel="stylesheet" href="/web/session-recovery.css">
<canvas id="canvas" width="800" height="600"></canvas>
<script>
  const commands = []
  let currentTime = Date.now()
  Date.now = () => currentTime
  window.Module = {
    FS: {
      readdir: () => ['Quest.vsgm1', 'Older.vsgm1'],
      stat: (path) => ({size: 128, mtime: path.endsWith('Quest.vsgm1') ? 200 : 100}),
    },
    _vcmiMobileCommand: (...parameters) => commands.push(parameters.slice(0, 2)),
  }
  window.recoveryFixture = {
    commands,
    advanceChoiceWindow: () => currentTime += 2000,
    send(detail) {window.dispatchEvent(new CustomEvent('goonk-state', {detail}))},
  }
  document.addEventListener('DOMContentLoaded', () => {
    queueMicrotask(() => window.recoveryFixture.send({mode: 'menu'}))
  })
</script>
<script type="module" src="/web/session-recovery.mjs"></script>`

const loadState = {
  mode: 'load',
  lobbyReady: true,
  maps: [
    {
      index: 7,
      file: 'Saves/Quest.vsgm1',
      name: 'Quest',
      scenario: '000-Goonk',
    },
  ],
}

async function setup(page, source, language, phase) {
  await silenceTestAudio(page)
  await page.addInitScript((locale) => {
    localStorage.setItem('heroes-goonk.language', locale)
  }, language)
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/recovery-fixture')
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
  const url = new URL('/recovery-fixture', origin)
  if (phase === 'custom-opening')
    url.searchParams.set('custom-game', '[4,2,108,1,0]')
  await page.goto(url.href)
  await waitForPhase(page, phase === 'custom-opening' ? phase : 'opening')
}

const send = (page, state) =>
  page.evaluate((detail) => window.recoveryFixture.send(detail), state)
const waitForPhase = (page, phase) =>
  page.waitForFunction(
    (expected) => window.goonkSessionRecovery?.phase === expected,
    phase,
    { timeout: 5000 },
  )

async function drivePhase(page, phase) {
  if (phase === 'opening' || phase === 'custom-opening') return
  if (phase === 'failed') {
    await send(page, { ...loadState, maps: [] })
    return
  }
  await send(page, loadState)
  await send(page, { ...loadState, selectedIndex: 7 })
  if (phase === 'returning')
    await page.locator('.session-recovery button').click()
  if (phase === 'starting') {
    await page.evaluate(() => window.recoveryFixture.advanceChoiceWindow())
    await send(page, { ...loadState, selectedIndex: 7 })
  }
}

function recoveryStatus(language, phase) {
  const expected =
    language === 'fr'
      ? {
          opening:
            'Recherche de la dernière sauvegarde enregistrée sur cet appareil…',
          ready: '000-Goonk',
          starting: 'Chargement de la dernière sauvegarde…',
          failed:
            'Aucune sauvegarde locale compatible. Choisis une partie manuellement.',
          returning: 'Retour au menu principal…',
          'custom-opening': 'Préparation des options de la partie…',
        }
      : {
          opening: 'Looking for the latest save on this device…',
          ready: '000-Goonk',
          starting: 'Loading your latest save…',
          failed: 'No compatible local save found. Choose a game manually.',
          returning: 'Returning to the main menu…',
          'custom-opening': 'Preparing game options…',
        }
  return expected[phase]
}

function commandsForPhase(phase) {
  if (phase === 'custom-opening') return [[20, 2]]
  const commands = [[23, 0]]
  if (phase === 'opening' || phase === 'failed') return commands
  commands.push([27, 7])
  if (phase === 'starting') commands.push([22, 0])
  if (phase === 'returning') commands.push([0, 0])
  return commands
}

async function capture(browser, source, { viewport, language, phase }) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: 2,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    await setup(page, source, language, phase)
    await drivePhase(page, phase)
    await waitForPhase(page, phase)
    assert.deepEqual(
      await page.evaluate(() => window.recoveryFixture.commands),
      commandsForPhase(phase),
    )
    const dialog = page.locator('.session-recovery')
    await dialog.waitFor()
    const heading =
      language === 'fr' ? 'Reprise de ta partie' : 'Resume your game'
    assert.equal(await dialog.locator('h2').textContent(), heading)
    const chooseAnother = dialog.locator('button')
    const canChooseAnother = !['starting', 'returning'].includes(phase)
    assert.equal(await chooseAnother.isVisible(), canChooseAnother)
    if (source === root)
      assert.equal(await chooseAnother.count(), Number(canChooseAnother))
    assert.equal(
      await dialog.locator('p').textContent(),
      recoveryStatus(language, phase),
    )
    await page.mouse.move(0, 0)
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise((complete) =>
        requestAnimationFrame(() => requestAnimationFrame(complete)),
      )
    })
    const image = await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
    })
    if (['failed', 'ready', 'returning'].includes(phase)) {
      if (phase !== 'returning') await chooseAnother.click()
      await waitForPhase(page, 'returning')
      if (source === root) await chooseAnother.waitFor({ state: 'detached' })
      await send(page, { mode: 'menu' })
      await waitForPhase(page, 'dismissed')
      await dialog.waitFor({ state: 'hidden' })
      assert.deepEqual(
        await page.evaluate(() => window.recoveryFixture.commands.at(-1)),
        [0, 0],
      )
    }
    assert.deepEqual(errors, [])
    return image
  } catch (error) {
    throw new Error(
      `Session recovery ${viewport.width}×${viewport.height} ${language} ${phase}`,
      { cause: error },
    )
  } finally {
    await page.close()
  }
}

async function compareRecovery(browser, reference, output, scenario) {
  const { browserName, viewport, language, phase } = scenario
  const name = `${browserName}-${language}-${viewport.width}x${viewport.height}-${phase}`
  const expected = await capture(browser, reference, scenario)
  const actual = await capture(browser, root, scenario)
  const { changedPixels, diff } = compareStorybookPixels(expected, actual)
  await writeFile(join(output, `${name}-expected.png`), expected)
  await writeFile(join(output, `${name}-actual.png`), actual)
  const difference = join(output, `${name}-diff.png`)
  if (changedPixels) await writeFile(difference, PNG.sync.write(diff))
  else await rm(difference, { force: true })
  return { name, changedPixels }
}

const [referenceRoot, outputRoot] = process.argv.slice(2)
if (!referenceRoot || !outputRoot)
  throw new Error(
    'Usage: compare-session-recovery.mjs <reference checkout> <output>',
  )
const reference = resolve(referenceRoot)
const output = resolve(outputRoot)
await mkdir(output, { recursive: true })
const comparisons = []
for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  for (const language of ['fr', 'en']) {
    for (const viewport of viewports) {
      const browser = await launchForCapture(engine)
      try {
        for (const phase of phases) {
          comparisons.push(
            await compareRecovery(browser, reference, output, {
              browserName,
              viewport,
              language,
              phase,
            }),
          )
        }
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
  `${comparisons.length} session recovery comparisons, ${differences.length} differences.`,
)
if (differences.length) {
  console.error(differences)
  process.exitCode = visualExitCode('session-recovery', differences.length)
}
