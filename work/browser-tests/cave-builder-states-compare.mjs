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
import { silenceTestAudio } from './silent-audio.mts'
import { launchForCapture } from './stable-capture.mts'
import { settledCapture } from './settled-capture.mts'
import { initial, scenarios } from './cave-builder-qualification-states.mts'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
function fixture(locale, example) {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/mobile-followup.css"><link rel="stylesheet" href="/web/cave-builder.css">
    <section id="mobile-app" data-mode="town"><header class="mobile-top"></header><main class="mobile-play"></main><nav class="mobile-nav"></nav></section>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createCaveBuilder } from '/web/cave-builder.mjs'
      setLanguage(${JSON.stringify(locale)})
      const root = document.getElementById('mobile-app')
      const builder = createCaveBuilder({
        root,
        command(...args) {
          fetch('/engine/builder', {method:'POST',body:JSON.stringify(args)})
            .then((response) => response.json())
            .then((state) => { root.dataset.mode = state.mode; builder.update(state) })
        },
      })
      builder.update(${JSON.stringify({ mode: 'town', caveBuilder: { ...initial, ...example.data } })})
    </script>`
}

const contentTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function connect(page, source, locale, example) {
  const calls = []
  const errors = []
  let acknowledge
  const ack = new Promise((complete) => {
    acknowledge = complete
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const request = route.request()
    const { origin: sourceOrigin, pathname } = new URL(request.url())
    if (sourceOrigin !== origin) return route.abort()
    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, example),
      })
    }
    if (pathname === '/engine/builder' && request.method() === 'POST') {
      calls.push(request.postDataJSON())
      await ack
      const state =
        example.received === null
          ? { mode: 'battle' }
          : { mode: 'town', caveBuilder: { ...initial, ...example.received } }
      return route.fulfill({ json: state })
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
  return { acknowledge, calls, errors }
}

async function sample(page, source, locale, name, example) {
  const boundary = await connect(page, source, locale, example)
  try {
    const title = locale === 'fr' ? 'Bâtisseur' : 'Builder'
    await page.getByRole('button', { name: title, exact: true }).click()
    const dialog = page.getByRole('dialog', { name: title, exact: true })
    const confirm = dialog.getByRole('button', {
      name: locale === 'fr' ? 'Confirmer' : 'Confirm',
      exact: true,
    })
    await expect(confirm).toBeDisabled()
    if (example.action) {
      const action = dialog.getByRole('button', {
        name: example.action[locale],
      })
      await action.press('Enter')
      await expect(action).toHaveAttribute('aria-pressed', 'true')
      await expect(confirm).toBeEnabled()
    }
    if (example.disabled)
      await expect(
        dialog.getByRole('button', { name: example.disabled[locale] }),
      ).toBeDisabled()
    if (example.absent)
      await expect(
        dialog.getByRole('button', { name: example.absent[locale] }),
      ).toHaveCount(0)
    if (example.text)
      await expect(
        dialog.getByText(example.text[locale], { exact: true }),
      ).toBeVisible()
    await page.mouse.move(-1, -1)
    const sampleImage = await settledCapture(page)
    if (example.command) {
      await confirm.press('Enter')
      await expect(dialog.getByRole('status')).toHaveText('En attente du jeu…')
      await expect.poll(() => boundary.calls.length).toBe(1)
      assert.deepEqual(boundary.calls, [example.command])
      boundary.acknowledge()
      if (example.received === null) {
        await expect(dialog).toHaveCount(0)
      } else {
        await expect(confirm).toBeDisabled()
        await expect(dialog.getByRole('status')).not.toHaveText(
          'En attente du jeu…',
        )
      }
    } else {
      assert.deepEqual(boundary.calls, [])
    }
    assert.deepEqual(boundary.errors, [])
    return sampleImage
  } catch (error) {
    throw new Error(
      JSON.stringify({
        name,
        locale,
        viewport: page.viewportSize(),
        errors: boundary.errors,
      }),
      { cause: error },
    )
  } finally {
    boundary.acknowledge()
  }
}

async function runPair(browser, viewport, locale, name, example) {
  const captures = []
  for (const source of [reference, workspace]) {
    const page = await browser.newPage({
      viewport,
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    try {
      captures.push(await sample(page, source, locale, name, example))
    } finally {
      await page.close()
    }
  }
  return captures
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en']) {
      for (const viewport of viewports) {
        for (const [name, example] of Object.entries(scenarios)) {
          const [expected, actual] = await runPair(
            browser,
            viewport,
            locale,
            name,
            example,
          )
          const key = `${engine}-${locale}-${viewport.width}-${name}`
          await writeFile(join(output, key + '-expected.png'), expected)
          await writeFile(join(output, key + '-actual.png'), actual)
          const { changedPixels } = compareStorybookPixels(expected, actual)
          evidence.push({
            entry: 'cave-builder',
            engine,
            locale,
            viewport,
            state: name,
            changedPixels,
            assertions: example.command
              ? [
                  'exact-selected-command',
                  'pending-until-acknowledged',
                  'state-changed-on-acknowledgement',
                ]
              : [
                  'unavailable-action',
                  'reason-visible',
                  'native-command-absent',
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
assert.equal(evidence.length, 128)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
