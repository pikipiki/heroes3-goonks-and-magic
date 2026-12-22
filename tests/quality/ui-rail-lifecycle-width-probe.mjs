import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium, selectors, webkit } from 'playwright'
import { expect } from 'playwright/test'
import { screenCases, stateFor } from '../../work/browser-tests/material-screen-cases.mjs'
import { launchForCapture } from '../../work/browser-tests/stable-capture.mjs'
import { silenceTestAudio } from '../../work/browser-tests/silent-audio.mjs'
import { compareStorybookPixels } from './storybook-pixels.mjs'

const output = process.env.REVIEW_OUTPUT
const referenceRoot = process.env.GOONK_RAIL_LIFECYCLE_REFERENCE
const referenceFiles = new Map(await Promise.all(
  ['rail-chrome.mjs', 'purchase-context.css'].map(async (filename) => [
    '/web/ui/' + filename, await readFile(path.join(referenceRoot, filename)),
  ]),
))
selectors.setTestIdAttribute('data-ui-rail-close')
const origin = 'http://recruitment-rail.test'
const moduleRoot = path.resolve('web')
const fixtureName = 'hall'
const state = stateFor(screenCases.find(([name]) => name === fixtureName))
state.resources = [99999, 99999, 99999, 99999, 99999, 99999, 99999999, 99999]
const formats = [{ width: 716, height: 279 }, { width: 844, height: 390 }]
const labels = {
  fr: { close: 'Fermer', menu: 'Menu', resources: 'Ressources disponibles', resourceNames: ['Bois', 'Mercure', 'Minerai', 'Soufre', 'Cristaux', 'Gemmes', 'Or', 'Ressource 8'] },
  en: { close: 'Close', menu: 'Menu', resources: 'Available resources', resourceNames: ['Wood', 'Mercury', 'Ore', 'Sulfur', 'Crystal', 'Gems', 'Gold', 'Resource 8'] },
}
const outcomes = []
const failures = []
const digest = (data) => createHash('sha256').update(data).digest('hex')

function fixture(language) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/game-menu.css">
  <link rel="stylesheet" href="/web/h3-theme.css"><link rel="stylesheet" href="/web/mobile-upgrade.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <output aria-label="Exit acknowledgements"></output>
  <script>window.Module={_vcmiMobileEnable(){},_vcmiMobileCommand(){}};</script>
  <script type="module">
    import '/web/mobile.mjs';
    import '/web/game-menu.mjs';
    import {setLanguage} from '/web/i18n.mjs';
    setLanguage(${JSON.stringify(language)});
    const nativeState = ${JSON.stringify(state)};
    const acknowledged = document.querySelector('output');
    let exits = 0;
    window.Module = {
      _vcmiMobileEnable(){},
      _vcmiMobileCommand(command){
        if (command !== 43) return;
        exits += 1;
        acknowledged.textContent = 'Exit ' + exits;
        dispatchEvent(new CustomEvent('goonk-state',{detail:{...nativeState,mode:'map'}}));
      }
    };
    const show = () => dispatchEvent(new CustomEvent('goonk-state',{detail:nativeState}));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show, {once:true});
    else show();
  </script>`
}

async function serve(page, language, expected) {
  await page.route(origin + '/**', async (route) => {
    const requested = new URL(route.request().url()).pathname
    if (requested === '/') {
      await route.fulfill({ contentType: 'text/html', body: fixture(language) })
      return
    }
    if (requested === '/opfs-worker.js') {
      await route.fulfill({ contentType: 'text/javascript', body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};' })
      return
    }
    if (expected && referenceFiles.has(requested)) {
      const contentType = requested.endsWith('.css') ? 'text/css' : 'text/javascript'
      await route.fulfill({ contentType, body: referenceFiles.get(requested) })
      return
    }
    const filename = path.resolve(moduleRoot, '.' + requested.slice(4))
    if (!requested.startsWith('/web/') || !filename.startsWith(moduleRoot + path.sep)) {
      await route.abort()
      return
    }
    await route.fulfill({ path: filename }).catch(() => route.abort())
  })
}

async function box(locator) {
  const size = await locator.boundingBox()
  assert.ok(size)
  return size
}

async function geometry(dialog, language) {
  const names = labels[language]
  const close = dialog.getByRole('button', { name: names.close, exact: true })
  const menu = dialog.getByRole('button', { name: names.menu, exact: true })
  const list = dialog.getByRole('list', { name: names.resources, exact: true })
  await expect(list.getByRole('listitem')).toHaveCount(8)
  await expect(dialog).toHaveCSS('border-top-width', '1px')
  const [paper, exit, entry] = await Promise.all([box(dialog), box(close), box(menu)])
  const items = await Promise.all(names.resourceNames.map(async (name) => {
    const item = list.getByRole('listitem', { name: new RegExp('^' + name + '[:\\s]') })
    const amount = item.getByText(/[0-9]/)
    await expect(amount).toBeVisible()
    return { cell: await box(item), amount: await box(amount) }
  }))
  const clearances = items.map(({ amount }) => exit.x - amount.x - amount.width)
  const columnClearances = items.slice(0, -1).flatMap(({ amount }, index) => {
    const next = items[index + 1]
    return next.amount.y === amount.y ? [next.cell.x - amount.x - amount.width] : []
  })
  const heading = dialog.getByRole('heading', { level: 2 }).first()
  const title = await heading.isVisible() ? await box(heading) : null
  return { paper, exit, entry, title, clearances, columnClearances }
}

async function collect(browser, language, viewport, label) {
  const page = await browser.newPage({ viewport, hasTouch: true, serviceWorkers: 'block' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    page.setDefaultTimeout(7500)
    await silenceTestAudio(page)
    await serve(page, language, label === 'expected')
    await page.goto(origin)
    const dialog = page.getByRole('dialog').last()
    await expect(dialog).toBeVisible()
    const landscape = viewport.width > viewport.height
    const measurements = landscape ? await geometry(dialog, language) : null
    const image = await page.screenshot({ animations: 'disabled', caret: 'hide' })
    const close = dialog.getByRole('button', { name: labels[language].close, exact: true })
    await expect(close).toHaveCount(1)
    await expect(page.getByTestId('')).toHaveCount(1)
    await close.click()
    await expect(page.getByRole('status', { name: 'Exit acknowledgements' })).toHaveText('Exit 1')
    await expect(dialog).toHaveCount(0)
    await expect(page.getByTestId('')).toHaveCount(label === 'expected' ? 1 : 0)
    assert.deepEqual(errors, [])
    return { measurements, image, inactiveProxyCount: await page.getByTestId('').count() }
  } finally {
    await page.close()
  }
}

function validatePair(expected, actual, label) {
  assert.deepEqual(actual.measurements, expected.measurements)
  assert.ok(Math.min(...actual.measurements.clearances) >= 3)
  assert.ok(Math.min(...actual.measurements.columnClearances) >= 1)
  assert.equal(actual.inactiveProxyCount, 0)
  assert.equal(expected.inactiveProxyCount, 1)
  const { changedPixels } = compareStorybookPixels(expected.image, actual.image)
  assert.equal(changedPixels, 0, label + ' has a changed active rail')
  return { changedPixels, referenceInactiveProxyCount: expected.inactiveProxyCount, candidateInactiveProxyCount: actual.inactiveProxyCount }
}

await mkdir(path.join(output, 'actual'), { recursive: true })
await mkdir(path.join(output, 'expected'), { recursive: true })
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const language of Object.keys(labels)) {
      for (const viewport of formats) {
        const label = [engineName, language, viewport.width, viewport.height].join('-')
        try {
          const expected = await collect(browser, language, viewport, 'expected')
          const actual = await collect(browser, language, viewport, 'actual')
          await writeFile(path.join(output, 'expected', label + '.png'), expected.image)
          await writeFile(path.join(output, 'actual', label + '.png'), actual.image)
          const assessment = validatePair(expected, actual, label)
          outcomes.push({ label, viewport, expected: expected.measurements, actual: actual.measurements, assessment, expectedSha256: digest(expected.image), actualSha256: digest(actual.image) })
        } catch (error) {
          failures.push({ label, error: String(error) })
        }
      }
    }
  } finally {
    await browser.close()
  }
}
await writeFile(path.join(output, 'comparison.json'), JSON.stringify({ outcomes, failures }, null, 2) + '\n')
assert.deepEqual(failures, [])
assert.equal(outcomes.length, 8)
