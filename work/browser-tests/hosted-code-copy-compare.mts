import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { silenceTestAudio } from './silent-audio.mjs'
import { launchForCapture } from './stable-capture.mjs'

import type { Browser, Page } from 'playwright-core'
import type { ScreenViewport } from './qualify-screen-capture.types.mts'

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
const fakeCode = 'TEST-1234'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const phrases: Record<
  string,
  { copy: string; input: string; success: string; denied: string }
> = {
  fr: {
    copy: 'Copier mon code personnel',
    input: 'Code personnel de reprise',
    success: 'Code personnel copié.',
    denied: 'Copie le code sélectionné.',
  },
  en: {
    copy: 'Copy my personal code',
    input: 'Personal resume code',
    success: 'Personal code copied.',
    denied: 'Copy the selected code.',
  },
}

function fixture(locale: string): string {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/game-menu.css">
    <main id="mobile-app"><dialog id="game-menu" data-page="hosted-match" open><div id="copy-fixture" class="hosted-saved-actions"></div></dialog></main>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createHostedCodeCopy } from '/web/hosted-code-copy.mjs'
      setLanguage(${JSON.stringify(locale)})
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { async writeText(value) {
          const result = await fetch('/clipboard', { method: 'POST', body: value })
          if (!result.ok) throw new DOMException('Clipboard denied', 'NotAllowedError')
        } },
      })
      const control = createHostedCodeCopy(${locale === 'fr'})
      control.setCode(${JSON.stringify(fakeCode)})
      control.button.addEventListener('click', control.copy)
      document.getElementById('copy-fixture').append(control.element)
    </script>`
}

const contentTypes: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
}

const hash = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

async function sample(
  page: Page,
  source: string,
  locale: string,
  denied: boolean,
): Promise<Buffer> {
  const calls: (string | null)[] = []
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const request = route.request()
    const { origin: sourceOrigin, pathname } = new URL(request.url())
    if (sourceOrigin !== origin) return route.abort()

    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale),
      })
    }

    if (pathname === '/clipboard' && request.method() === 'POST') {
      calls.push(request.postData())

      return route.fulfill({ status: denied ? 403 : 204 })
    }

    const mime = contentTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })

    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  await page.goto(origin + '/fixture')
  const labels = phrases[locale]
  if (labels === undefined) {
    throw new Error('Missing labels')
  }

  const copy = page.getByRole('button', { name: labels.copy })
  const status = page.getByRole('status')
  const fallback = page.getByRole('textbox', {
    name: labels.input,
    includeHidden: true,
  })
  await expect(status).toBeEmpty()
  await expect(fallback).toHaveCount(0)
  await copy.press('Enter')
  await expect(status).toHaveText(denied ? labels.denied : labels.success)
  if (denied) {
    await expect(fallback).toHaveValue(fakeCode)
    await expect(fallback).toBeFocused()
    await expect(fallback).toHaveJSProperty('selectionStart', 0)
    await expect(fallback).toHaveJSProperty('selectionEnd', fakeCode.length)
  } else {
    await expect(fallback).toHaveCount(0)
    await expect(copy).toBeFocused()
    await expect(copy).toHaveCSS('outline-style', 'solid')
    await copy.blur()
    await expect(copy).not.toBeFocused()
  }

  assert.deepEqual(calls, [fakeCode])
  assert.deepEqual(errors, [])

  return page.screenshot({ animations: 'disabled', caret: 'hide' })
}

async function capturePair(
  browser: Browser,
  viewport: ScreenViewport,
  locale: string,
  denied: boolean,
): Promise<Buffer[]> {
  const images: Buffer[] = []
  for (const source of [reference, workspace]) {
    if (source === undefined) {
      throw new Error('Missing source')
    }

    const page = await browser.newPage({
      viewport,
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    try {
      images.push(await sample(page, source, locale, denied))
    } finally {
      await page.close()
    }
  }

  return images
}

const paintAttempts = 3

async function pair(
  browser: Browser,
  viewport: ScreenViewport,
  locale: string,
  denied: boolean,
): Promise<{ expected: Buffer; actual: Buffer; changedPixels: number }> {
  let result
  for (let attempt = 0; attempt < paintAttempts; ++attempt) {
    const [expected, actual] = await capturePair(
      browser,
      viewport,
      locale,
      denied,
    )
    if (expected === undefined) {
      throw new Error('Missing reference')
    }

    if (actual === undefined) {
      throw new Error('Missing capture')
    }

    const { changedPixels } = compareStorybookPixels(expected, actual)
    result = { expected, actual, changedPixels }
    if (changedPixels === 0) break
  }

  if (result === undefined) {
    throw new Error('Missing comparison')
  }

  return result
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(phrases)) {
      for (const viewport of viewports) {
        for (const denied of [false, true]) {
          const state = denied ? 'clipboard-denied' : 'clipboard-copied'
          const { expected, actual, changedPixels } = await pair(
            browser,
            viewport,
            locale,
            denied,
          )
          const key = `${engine}-${locale}-${viewport.width}-${state}`
          await writeFile(join(output, key + '-expected.png'), expected)
          await writeFile(join(output, key + '-actual.png'), actual)
          evidence.push({
            entry: 'hosted-code-copy',
            engine,
            locale,
            viewport,
            state,
            changedPixels,
            assertions: denied
              ? [
                  'exact-clipboard-request',
                  'localized-failure',
                  'fallback-focus',
                  'selected-code',
                ]
              : [
                  'exact-clipboard-request',
                  'localized-success',
                  'fallback-absent',
                ],
            expectedSha256: hash(expected),
            actualSha256: hash(actual),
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
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
