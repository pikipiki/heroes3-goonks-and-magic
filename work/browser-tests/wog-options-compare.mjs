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
import { PNG } from '../../tests/quality/node_modules/pngjs/lib/png.js'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { silenceTestAudio } from './silent-audio.mts'
import { settledCapture } from './settled-capture.mts'
import { launchForCapture } from './stable-capture.mts'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const emblemRiver = Buffer.from('44777fff', 'hex')
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const phrases = {
  fr: {
    group: 'Commandants',
    option: 'Oui',
    pending: 'Application du réglage…',
    done: 'Options à jour.',
  },
  en: {
    group: 'Commanders',
    option: 'On',
    pending: 'Applying setting…',
    done: 'Options up to date.',
  },
}

function fixture(locale) {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/lobby-choices.css">
    <main id="mobile-app"></main>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createLobbySetup } from '/web/lobby-setup.mjs'
      setLanguage(${JSON.stringify(locale)})
      const state = {
        mode: 'lobby', lobbyReady: true, lobbyHumanCount: 1,
        maps: [{ index: 0, name: 'River' }], selectedMap: 'River',
        wogOptionsEditable: true, wogOptions: Array(6).fill(-1),
      }
      async function send(action, index, value) {
        const response = await fetch('/engine', {
          method: 'POST', body: JSON.stringify({action, index, value}),
        })
        const ack = await response.json()
        state.wogOptions[ack.index] = ack.value
        receive()
      }
      const menu = document.getElementById('mobile-app')
      const setup = createLobbySetup({ root: menu.parentElement, menu, send, onChange: receive })
      function receive() {
        if (!setup.observe(state)) setup.update(state)
      }
      receive()
    </script>`
}

const contentTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function connect(page, source, locale) {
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
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    }
    if (pathname === '/engine' && request.method() === 'POST') {
      calls.push(request.postDataJSON())
      await ack
      return route.fulfill({ json: { index: 0, value: 1 } })
    }
    const mime = contentTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })
    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  const [emblem] = await Promise.all([
    page.waitForResponse(origin + '/web/h3-theme/adventure-map.svg'),
    page.goto(origin + '/fixture'),
  ])
  assert.equal(emblem.status(), 200)
  assert.equal(await emblem.finished(), null)
  return { acknowledge, calls, errors }
}

async function sample(page, source, locale) {
  const boundary = await connect(page, source, locale)
  try {
    const labels = phrases[locale]
    const section = page.getByRole('button', { name: 'Options WoG' })
    const group = page.getByRole('radiogroup', {
      name: labels.group,
      exact: true,
    })
    const option = group.getByRole('radio', {
      name: labels.option,
      exact: true,
    })
    const status = page.getByRole('status')
    const capture = () => settledCapture(page)
    await expect(section).toHaveAttribute('aria-expanded', 'false')
    await expect(group).toBeHidden()
    let collapsed
    await expect
      .poll(async () => {
        collapsed = await capture()
        const pixels = PNG.sync.read(collapsed).data
        return pixels.indexOf(emblemRiver) % emblemRiver.length === 0
      })
      .toBe(true)
    await section.press('Enter')
    await expect(section).toHaveAttribute('aria-expanded', 'true')
    await expect(option).toBeEnabled()
    await expect(status).toHaveText(labels.done)
    await option.scrollIntoViewIfNeeded()
    const expanded = await capture()
    const request = page.waitForRequest(
      (entry) => entry.url() === origin + '/engine',
    )
    await option.press('Space')
    await request
    await expect(option).toBeChecked()
    await expect(option).toBeDisabled()
    await expect(status).toHaveText(labels.pending)
    const pending = await capture()
    boundary.acknowledge()
    await expect(option).toBeChecked()
    await expect(option).toBeEnabled()
    await expect(status).toHaveText(labels.done)
    let confirmed
    await expect
      .poll(async () => {
        const image = await capture()
        if (confirmed?.equals(image)) return true
        confirmed = image
        return false
      })
      .toBe(true)
    assert.deepEqual(boundary.calls, [{ action: 109, index: 0, value: 1 }])
    assert.deepEqual(boundary.errors, [])
    return { collapsed, expanded, pending, confirmed }
  } finally {
    boundary.acknowledge()
  }
}

async function pair(browser, viewport, locale) {
  const images = []
  for (const source of [reference, workspace]) {
    const page = await browser.newPage({
      viewport,
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    try {
      images.push(await sample(page, source, locale))
    } finally {
      await page.close()
    }
  }
  return images
}

const checks = {
  collapsed: ['options-collapsed'],
  expanded: ['setting-visible', 'available'],
  pending: [
    'command-issued',
    'selection-checked',
    'setting-disabled',
    'pending-announced',
  ],
  confirmed: [
    'acknowledgement-received',
    'selection-retained',
    'setting-enabled',
    'confirmed-announced',
  ],
}
const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(phrases)) {
      for (const viewport of viewports) {
        const [before, after] = await pair(browser, viewport, locale)
        for (const [state, actual] of Object.entries(after)) {
          const expected = before[state]
          const key = `${engine}-${locale}-${viewport.width}-${state}`
          await writeFile(join(output, key + '-expected.png'), expected)
          await writeFile(join(output, key + '-actual.png'), actual)
          const { changedPixels } = compareStorybookPixels(expected, actual)
          evidence.push({
            entry: 'wog-options',
            engine,
            locale,
            viewport,
            state,
            changedPixels,
            assertions: checks[state],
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
assert.equal(evidence.length, 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
