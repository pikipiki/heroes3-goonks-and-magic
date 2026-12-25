import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { silenceTestAudio } from '../../work/browser-tests/silent-audio.mjs'
import {
  assertInstallResult,
  beginInstallFixture,
  showInstallPhase,
} from './boot-install-fixture.mjs'
import { visualExitCode } from './visual-changes.mjs'
import { compareStorybookPixels } from './storybook-pixels.mjs'
import { launchForCapture } from '../../work/browser-tests/stable-capture.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const requireGame = createRequire(join(root, 'package.json'))
const { chromium, webkit } = requireGame('playwright-core')
const [referenceRoot, packagedRoot, outputRoot] = process.argv.slice(2)
if (!referenceRoot || !packagedRoot || !outputRoot) {
  throw new Error(
    'Usage: compare-temporary-boot.mjs <reference checkout> <packaged game> <output>',
  )
}
const reference = resolve(referenceRoot)
const site = resolve(packagedRoot)
const output = resolve(outputRoot)
const temporaryPhases = ['engine', 'download', 'ready', 'failure']
const installPhases = [
  'install-download',
  'install-ready',
  'install-storage-quota',
  'install-catalogue-error',
]
const viewports = [
  { width: 320, height: 568 },
  { width: 844, height: 390 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const origin = 'http://localhost'
const styles = [
  '/web/ui/tokens.css',
  '/web/boot-screen.css',
  '/web/loading.css',
  '/web/h3-theme.css',
]
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  ${styles.map((href) => `<link rel="stylesheet" href="${href}">`).join('')}
  <body data-goonk-boot><div id="spinner"><img class="spinner-logo" src="/dosvcmi.png" alt=""><div id="status"></div></div></body>`

async function serveFixture(page, source) {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture')
      return route.fulfill({ contentType: 'text/html', body: fixture })
    if (url.pathname === '/dosvcmi.png')
      return route.fulfill({ path: join(site, 'dosvcmi.png') })
    if (!url.pathname.startsWith('/web/')) return route.abort()
    const mimeTypes = { '.mjs': 'text/javascript', '.css': 'text/css' }
    try {
      return await route.fulfill({
        path: findBrowserModuleFile(source, url.pathname.slice(1)),
        contentType: mimeTypes[extname(url.pathname)],
      })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      return route.fulfill({ status: 404 })
    }
  })
}

async function showPhase(page, phase) {
  await page.evaluate(async (step) => {
    const { createTemporaryBoot } = await import('/web/boot-screen.mjs')
    const boot = createTemporaryBoot(document.querySelector('#status'))
    if (step === 'engine') return
    await boot.start()
    boot.plan(16 * 1024 * 1024)
    boot.progress(4 * 1024 * 1024)
    if (step === 'failure') boot.fail(new Error('Simulated download failure'))
    if (step === 'ready') {
      window.goonkTemporaryBoot = boot
      window.dispatchEvent(
        new CustomEvent('goonk-state', {
          detail: { mode: 'menu', rect: { w: 800, h: 600 } },
        }),
      )
    }
  }, phase)
}

async function capture(browser, source, viewport, phase) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const installation = installPhases.includes(phase)
  let releaseDownload
  try {
    await silenceTestAudio(page)
    await serveFixture(page, source)
    if (installation)
      releaseDownload = await beginInstallFixture(page, origin, phase)
    await page.goto(origin + '/fixture')
    if (installation) await showInstallPhase(page, phase)
    else await showPhase(page, phase)
    const spinner = page.locator('#spinner')
    const notice = page.locator('.temporary-boot-ready')
    if (phase === 'ready') {
      await notice.waitFor()
      assert.equal(await notice.textContent(), '✓ Jeu chargé — prêt à jouer')
      assert(await spinner.isHidden())
      if (source === site) assert.equal(await spinner.count(), 0)
    } else {
      assert(await spinner.isVisible())
      if (source === site && !installation)
        assert.equal(await notice.count(), 0)
      if (phase === 'failure')
        assert(
          await page.getByRole('button', { name: 'Réessayer' }).isVisible(),
        )
    }
    await page.evaluate(async () => {
      await document.fonts.ready
      await document.querySelector('.spinner-logo')?.decode()
    })
    const screenshot = await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
    })
    if (installation) {
      releaseDownload()
      await assertInstallResult(page, phase)
    }
    if (phase === 'ready') {
      if (source === site)
        await page.evaluate(() => window.goonkTemporaryBoot.ready())
      assert.equal(await notice.count(), 1)
      await page.evaluate(() =>
        window.dispatchEvent(
          new CustomEvent('goonk-state', { detail: { mode: 'map' } }),
        ),
      )
      await notice.waitFor({ state: 'detached' })
    }
    assert.deepEqual(errors, [])
    return screenshot
  } finally {
    releaseDownload?.()
    await page.close()
  }
}

await mkdir(output, { recursive: true })
const results = []
for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const viewport of viewports) {
      for (const phase of [...temporaryPhases, ...installPhases]) {
        const key = `${name}-${viewport.width}-${phase}`
        const expected = await capture(browser, reference, viewport, phase)
        const actual = await capture(browser, site, viewport, phase)
        const { changedPixels, diff } = compareStorybookPixels(expected, actual)
        await writeFile(join(output, `${key}-expected.png`), expected)
        await writeFile(join(output, `${key}-actual.png`), actual)
        if (changedPixels)
          await writeFile(join(output, `${key}-diff.png`), PNG.sync.write(diff))
        results.push({ key, changedPixels })
      }
    }
  } finally {
    await browser.close()
  }
}
await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify(results, null, 2) + '\n',
)
const differences = results.filter(({ changedPixels }) => changedPixels > 0)
console.log(
  `${results.length} startup and installation comparisons, ${differences.length} differences.`,
)
if (differences.length) {
  console.error(differences)
  process.exitCode = visualExitCode('temporary-boot', differences.length)
}
