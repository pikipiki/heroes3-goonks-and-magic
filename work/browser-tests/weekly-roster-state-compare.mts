import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { extname, join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mts'
import { screenCases, stateFor } from './material-screen-cases.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'

import { requireFixture } from './file-response-fixture.mts'
import type { Shots } from './comparison-shots.types.mts'
import type { Page } from 'playwright-core'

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
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const languages: Record<
  string,
  { recruits: RegExp; table: string; close: RegExp; locked: string }
> = {
  fr: {
    recruits: /Recrues dans 1 jour/,
    table: 'Recrues par niveau',
    close: /fermer|close/i,
    locked: 'Verrouillée',
  },
  en: {
    recruits: /Recruits in 1 day/,
    table: 'Recruits by level',
    close: /fermer|close/i,
    locked: 'Locked',
  },
}
const states = ['map', 'town']

const hash = (data: Buffer): string =>
  createHash('sha256').update(data).digest('hex')

const mime: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
}

function fixture(locale: string, state: unknown): string {
  return `<!doctype html><html lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/mobile-upgrade.css"><link rel="stylesheet" href="/web/game-menu.css">
    <canvas id="canvas" width="800" height="600"></canvas>
    <script>
      window.Module = {
        _vcmiMobileEnable() {},
        _vcmiMobileCommand(code, argument) {
          if (code === 88) void window.recordWeeklyCommand(argument)
        },
        _vcmiMobilePointer() {},
      }
    </script>
    <script type="module">
      import '/web/mobile.mjs'
      import '/web/game-menu.mjs'
      import { setLanguage } from '/web/i18n.mjs'
      setLanguage(${JSON.stringify(locale)})
      dispatchEvent(new CustomEvent('goonk-state', { detail: ${JSON.stringify(state)} }))
    </script>`
}

async function prepare(
  page: Page,
  source: string,
  locale: string,
  state: unknown,
  commands: unknown[],
): Promise<void> {
  await silenceTestAudio(page)
  await page.exposeFunction('recordWeeklyCommand', (argument: unknown) =>
    commands.push(argument),
  )
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()

    if (url.pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, state),
      })
    }

    if (url.pathname === '/opfs-worker.js') {
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
      })
    }

    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })

    try {
      return await route.fulfill(
        requireFixture(
          {
            contentType: mime[extname(url.pathname)],
            path: findBrowserModuleFile(source, url.pathname.slice(1)),
          },
          'file',
        ),
      )
    } catch (error) {
      if (typeof error !== 'object') {
        throw error
      }

      if (error === null) {
        throw error
      }

      if (!('code' in error)) {
        throw error
      }

      if (error.code !== 'ENOENT') throw error

      return route.fulfill({ status: 404 })
    }
  })
}

async function sample(
  page: Page,
  source: string,
  locale: string,
  mode: string,
): Promise<Shots> {
  const names = languages[locale]
  if (names === undefined) {
    throw new Error('Missing language')
  }

  const errors: string[] = []
  const commands: unknown[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const entry = screenCases.find(
    ([screen]) => screen === 'weekly-roster-' + mode,
  )
  assert.ok(entry)
  const state = { ...stateFor(entry), day: 7 }
  await prepare(page, source, locale, state, commands)
  await page.goto(origin + '/fixture?mobile=1')
  assert.deepEqual(errors, [])
  const calendar = page.getByRole('button', { name: names.recruits })
  const table = page.getByRole('table', {
    name: names.table,
    includeHidden: true,
  })
  const close = page
    .getByRole('dialog')
    .getByRole('button', { name: names.close })
  const expectedCommands: number[] = []
  let beforeClose
  for (const cycle of [1, 2, 3]) {
    await expect(calendar).toHaveAttribute('aria-expanded', 'false')
    await calendar.press('Enter')
    await expect(table).toBeVisible()
    await expect(table.getByRole('row')).toHaveCount(8)
    await expect(table.getByRole('img', { name: names.locked })).toHaveCount(4)
    if (cycle === 1)
      beforeClose = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })

    expectedCommands.push(1)
    await expect.poll(() => commands).toEqual(expectedCommands)
    await close.press('Enter')
    await expect(table).toHaveCount(0)
    await expect(calendar).toBeFocused()
    expectedCommands.push(0)
    await expect.poll(() => commands).toEqual(expectedCommands)
  }

  assert.deepEqual(errors, [])
  if (beforeClose === undefined) {
    throw new Error('Missing capture')
  }

  return [
    {
      state: mode,
      image: beforeClose,
      checks: [
        'one-day-reminder',
        'seven-levels',
        'four-locked-forms',
        'three-open-close-commands',
        'table-unmounted',
        'focus-restored',
        'no-page-error',
      ],
    },
  ]
}

await mkdir(output, { recursive: true })
const evidence = []
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const locale of Object.keys(languages)) {
      for (const viewport of viewports) {
        for (const mode of states) {
          const captures: Shots[] = []
          for (const source of [reference, workspace]) {
            const page = await browser.newPage({
              viewport,
              reducedMotion: 'reduce',
              hasTouch: true,
            })
            try {
              captures.push(await sample(page, source, locale, mode))
            } finally {
              await page.close()
            }
          }

          const [expected, actual] = captures
          if (expected === undefined) {
            throw new Error('Missing reference')
          }

          if (actual === undefined) {
            throw new Error('Missing capture')
          }

          for (const [index, result] of actual.entries()) {
            const expectedResult: Shots[number] | undefined = expected[index]
            if (expectedResult === undefined) {
              throw new Error('Missing expected result')
            }

            assert.equal(result.state, expectedResult.state)
            const prefix = `${engineName}-${locale}-${viewport.width}-${result.state}`
            const comparison = compareStorybookPixels(
              expectedResult.image,
              result.image,
            )
            await writeFile(
              join(output, prefix + '-expected.png'),
              expectedResult.image,
            )
            await writeFile(join(output, prefix + '-actual.png'), result.image)
            evidence.push({
              engineName,
              locale,
              viewport,
              state: result.state,
              checks: result.checks,
              changedPixels: comparison.changedPixels,
              referenceSHA256: hash(expectedResult.image),
              candidateSHA256: hash(result.image),
            })
          }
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
