import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { launchForCapture } from './stable-capture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const selected = process.env.WOG_WEBKIT_TABLET_RETRY === '1'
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
    <main id="mobile-app"><div class="mobile-play"><div class="lobby-scroll">
      <div class="lobby-extra-options"></div>
    </div></div></main>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createWogOptions } from '/web/wog-options.mjs'
      setLanguage(${JSON.stringify(locale)})
      const state = {
        mode: 'lobby', lobbyReady: true, wogOptionsEditable: true,
        wogOptions: Array(6).fill(-1),
      }
      const menu = document.getElementById('mobile-app')
      const options = createWogOptions({
        menu,
        onChange: () => options.update(state),
        async command(action, index, value) {
          const response = await fetch('/engine', {
            method: 'POST', body: JSON.stringify({action, index, value}),
          })
          const ack = await response.json()
          state.wogOptions[ack.index] = ack.value
          options.observe(state)
          options.update(state)
        },
      })
      options.update(state)
    </script>`
}

const contentTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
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
      path: resolve(source, '.' + pathname),
    })
  })
  await page.goto(origin + '/fixture')
  return { acknowledge, calls, errors }
}

async function sample(page, source, locale) {
  const boundary = await connect(page, source, locale)
  try {
    const labels = phrases[locale]
    const section = page.getByRole('button', { name: 'Options WoG' })
    const group = page.getByRole('group', { name: labels.group, exact: true })
    const option = group.getByRole('radio', {
      name: labels.option,
      exact: true,
    })
    const status = page.getByRole('status')
    const capture = () =>
      page.screenshot({ animations: 'disabled', caret: 'hide' })
    await expect(section).toHaveAttribute('aria-expanded', 'false')
    await expect(group).toBeHidden()
    const collapsed = await capture()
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
    if (selected) {
      await expect
        .poll(async () => {
          const image = await capture()
          if (confirmed?.equals(image)) return true
          confirmed = image
          return false
        })
        .toBe(true)
    } else {
      confirmed = await capture()
    }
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
  if (selected && engine !== 'webkit') continue
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(phrases)) {
      for (const viewport of viewports) {
        if (selected && viewport.width < 820) continue
        const [before, after] = await pair(browser, viewport, locale)
        for (const [state, actual] of Object.entries(after)) {
          if (selected && state !== 'confirmed') continue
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
assert.equal(evidence.length, selected ? 4 : 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
