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
import { launchForCapture } from './stable-capture.mts'

import type { Browser, Page } from 'playwright-core'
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
const dimensions = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 430, height: 932 },
  { width: 568, height: 280 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const mimes: Record<string, string> = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
const names: Record<string, { victory: string; noLosses: string }> = {
  fr: { victory: 'Victoire', noLosses: 'Aucune perte' },
  en: { victory: 'Victory', noLosses: 'No casualties' },
}
const setup = {
  mode: 'dialog',
  dialogKind: 'battle-result',
  battleResult: {
    won: true,
    description: 'Castle Dawn',
    sides: [
      {
        name: 'Sylvia',
        winner: true,
        losses: [{ id: 0, name: 'Pikeman', count: 1 }],
      },
      { name: 'Enemy', winner: false, losses: [] },
    ],
  },
}

const sha = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

function fixture(locale: string): string {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <link rel="stylesheet" href="/web/mobile-upgrade.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs';
    setLanguage(${JSON.stringify(locale)});
    const model=${JSON.stringify(setup)};
    function publish() { dispatchEvent(new CustomEvent('goonk-state', {detail: structuredClone(model)})); }
    window.Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobilePointer(){},_vcmiMobileCommand(){}};
    window.addEventListener('goonk-mobile-mounted',publish,{once:true});
    await import('/web/mobile.mjs');
  </script>`
}

async function install(
  page: Page,
  source: string,
  locale: string,
): Promise<string[]> {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', (route) => {
    const request = new URL(route.request().url())
    if (request.origin !== origin) return route.abort()

    if (request.pathname === '/fixture')
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })

    if (request.pathname === '/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
      })

    const file = resolve(source, '.' + decodeURIComponent(request.pathname))
    const mime = mimes[extname(file)]
    if (
      !mime ||
      !['web', 'mod'].some((folder) =>
        file.startsWith(resolve(source, folder) + sep),
      )
    )
      return route.abort()

    const servedFile = findBrowserModuleFile(
      source,
      decodeURIComponent(request.pathname.slice(1)),
    )

    return route.fulfill({ contentType: mime, path: servedFile })
  })
  await page.goto(origin + '/fixture?mobile=1')

  return errors
}

async function capture(page: Page): Promise<Buffer> {
  await page.mouse.move(8, 100)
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
    throw new Error('Missing screenshot')
  }

  return previous
}

async function observe(
  browser: Browser,
  viewport: ScreenViewport,
  locale: string,
  source: string,
): Promise<ScreenCaptures> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const errors = await install(page, source, locale)
    const labels = names[locale]
    if (labels === undefined) {
      throw new Error('Missing labels')
    }

    const dialog = page.getByRole('dialog', { name: labels.victory })
    await expect(
      dialog.getByRole('heading', { name: labels.victory, exact: true }),
    ).toBeVisible()
    const losses = dialog.getByRole('article')
    await expect(losses).toHaveCount(1)
    await expect(losses.getByText('−1', { exact: true })).toBeVisible()
    await expect(
      dialog.getByText(labels.noLosses, { exact: true }),
    ).toHaveCount(1)
    const battle = await capture(page)
    assert.deepEqual(errors, [])

    return { battle }
  } finally {
    await page.close()
  }
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(names)) {
      for (const viewport of dimensions) {
        const expected = await observe(browser, viewport, locale, reference)
        const actual = await observe(browser, viewport, locale, workspace)
        for (const [state, pixels] of Object.entries(actual)) {
          const label = `${state}-${engine}-${locale}-${viewport.width}`
          if (expected[state] === undefined) {
            throw new Error('Missing reference capture')
          }

          await writeFile(
            join(output, `${label}-expected.png`),
            expected[state],
          )
          await writeFile(join(output, `${label}-actual.png`), pixels)
          const { changedPixels } = compareStorybookPixels(
            expected[state],
            pixels,
          )
          evidence.push({
            label,
            state,
            engine,
            locale,
            viewport,
            changedPixels,
            expectedSha256: sha(expected[state]),
            actualSha256: sha(pixels),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}

await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
assert.equal(evidence.length, 32)
assert.deepEqual(
  evidence.filter((pair) => pair.changedPixels !== 0),
  [],
)
