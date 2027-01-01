import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { silenceTestAudio } from './silent-audio.mjs'
import { launchForCapture } from './stable-capture.mts'
import { observeStorageNavigation } from './qualify-storage-navigation-actions.mts'
import type { Page } from 'playwright-core'
import type {
  ScreenCaptures,
  ScreenViewport,
} from './qualify-screen-capture.types.mts'

const [workspace, reference, output] = process.argv.slice(2)
if (workspace === undefined) {
  throw new Error('Missing workspace')
}

if (reference === undefined) {
  throw new Error('Missing reference')
}

if (output === undefined) {
  throw new Error('Missing output')
}

const origin = 'http://localhost'

const digest = (value: Buffer): string =>
  createHash('sha256').update(value).digest('hex')

const formats: ScreenViewport[] = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const types: Record<string, string> = {
  '.css': 'text/css',
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
const map = {
  mode: 'map',
  sessionState: 6,
  turn: true,
  day: 2,
  heroName: 'Christian',
  audioMuted: false,
  soundVolume: 75,
  musicVolume: 75,
}
const storageTransport = `
  const fixture = new Map([['Data/game.bin',8192],['Saves/keep.vsgm1',2048]])
  export async function opfsList(root) {
    await fetch('/observed-storage-read')
    return Object.fromEntries([...fixture].map(([file,length]) => [root+'/'+file,{length}]))
  }
  export async function opfsUnlink() { throw Error('Navigation fixture must preserve saved and game files') }
  export async function opfsFlush() {}
`

function fixture(locale: string): string {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/game-menu.css">
  <link rel="stylesheet" href="/web/h3-theme.css"><link rel="stylesheet" href="/web/mobile-upgrade.css">
  <link rel="stylesheet" href="/web/mobile-followup.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs'
    setLanguage(${JSON.stringify(locale)})
    window.Module = { _vcmiMobileEnable(){}, _vcmiMobileCommand(){} }
    await import('/web/mobile.mjs')
    await import('/web/game-menu.mjs')
    window.dispatchEvent(new CustomEvent('goonk-state', {detail:${JSON.stringify(map)}}))
  </script>`
}

async function install(
  page: Page,
  source: string,
  locale: string,
  reads: string[],
): Promise<void> {
  await silenceTestAudio(page)
  await page.addInitScript(
    (language: string) =>
      localStorage.setItem('heroes-goonk.language', language),
    locale,
  )
  await page.route('**/*', (route) => {
    const request = new URL(route.request().url())
    if (request.origin !== origin) return route.abort()

    if (request.pathname === '/fixture')
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })

    if (request.pathname === '/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: storageTransport,
      })

    if (request.pathname === '/storage.html')
      return route.fulfill({
        contentType: 'text/html',
        path: join(source, 'web/storage.html'),
      })

    if (request.pathname === '/observed-storage-read') {
      reads.push(route.request().frame().url())

      return route.fulfill({ status: 204 })
    }

    const path = resolve(source, '.' + decodeURIComponent(request.pathname))
    const type = types[extname(path)]
    if (!type || !path.startsWith(resolve(source, 'web') + sep))
      return route.fulfill({ status: 404 })

    const servedFile = findBrowserModuleFile(
      source,
      decodeURIComponent(request.pathname.slice(1)),
    )

    return route.fulfill({ contentType: type, path: servedFile })
  })
  await page.goto(origin + '/fixture?mobile=1')
}

async function capture(page: Page): Promise<Buffer> {
  await page.mouse.move(2, 2)
  let previous: Buffer | undefined
  await expect
    .poll(async () => {
      const image = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      const stable = Boolean(previous?.equals(image))
      previous = image

      return stable
    })
    .toBe(true)
  if (previous === undefined) {
    throw new Error('Missing previous')
  }

  return previous
}

async function sample(
  page: Page,
  source: string,
  locale: string,
): Promise<ScreenCaptures> {
  const reads: string[] = []
  const errors: string[] = []
  const navigations: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url())
  })
  await install(page, source, locale, reads)
  try {
    const images = await observeStorageNavigation(page, origin, reads, () =>
      capture(page),
    )
    assert.deepEqual(errors, [])
    assert.deepEqual(navigations, [
      origin + '/fixture?mobile=1',
      origin + '/storage.html',
    ])

    return images
  } catch (error) {
    throw new Error(
      JSON.stringify({
        locale,
        errors,
        navigations,
        reads,
        snapshot: await page
          .getByRole('document')
          .ariaSnapshot()
          .catch(() => ''),
      }),
      { cause: error },
    )
  }
}

const comparisons: Array<{
  state: string
  browser: string
  locale: string
  viewport: ScreenViewport
  changedPixels: number
  expectedSha256: string
  actualSha256: string
}> = []
for (const browserType of [chromium, webkit]) {
  const browser = await launchForCapture(browserType)
  try {
    for (const locale of ['fr', 'en'])
      for (const viewport of formats) {
        const pairs: ScreenCaptures[] = []
        for (const source of [reference, workspace]) {
          const page = await browser.newPage({
            viewport,
            hasTouch: true,
            reducedMotion: 'reduce',
            serviceWorkers: 'block',
          })
          try {
            pairs.push(await sample(page, source, locale))
          } finally {
            await page.close()
          }
        }

        const [expected, actual] = pairs
        if (expected === undefined) {
          throw new Error('Missing expected capture')
        }

        if (actual === undefined) {
          throw new Error('Missing actual capture')
        }

        assert.deepEqual(Object.keys(expected), Object.keys(actual))
        for (const state of Object.keys(expected)) {
          if (expected[state] === undefined) {
            throw new Error('Missing expected capture')
          }

          if (actual[state] === undefined) {
            throw new Error('Missing actual capture')
          }

          const key = `${state}-${browserType.name()}-${locale}-${viewport.width}`
          await writeFile(join(output, key + '-expected.png'), expected[state])
          await writeFile(join(output, key + '-actual.png'), actual[state])
          comparisons.push({
            state,
            browser: browserType.name(),
            locale,
            viewport,
            changedPixels: compareStorybookPixels(
              expected[state],
              actual[state],
            ).changedPixels,
            expectedSha256: digest(expected[state]),
            actualSha256: digest(actual[state]),
          })
        }

        await writeFile(
          join(output, 'comparison.json'),
          JSON.stringify(comparisons, null, 2) + '\n',
        )
      }
  } finally {
    await browser.close()
  }
}

assert.equal(comparisons.length, 64)
assert.deepEqual(
  comparisons.filter((row) => row.changedPixels !== 0),
  [],
)
