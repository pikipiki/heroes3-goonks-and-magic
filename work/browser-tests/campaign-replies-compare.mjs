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
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { launchForCapture } from './stable-capture.mjs'
import { fixture, phrases, scenario } from './campaign-replies-fixture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const contentTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function setup(page, source, locale, example) {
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
        body: fixture(locale, example.state, phrases[locale].reply),
      })
    }
    if (pathname === '/engine/reply' && request.method() === 'POST') {
      calls.push(request.postDataJSON())
      await ack
      return route.fulfill({ json: { accepted: true } })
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

async function stableCapture(capture) {
  let retained
  await expect
    .poll(async () => {
      const next = await capture()
      if (retained?.equals(next)) return true
      retained = next
      return false
    })
    .toBe(true)
  return retained
}

async function sample(page, source, locale, kind) {
  const example = scenario(kind, phrases[locale])
  const server = await setup(page, source, locale, example)
  try {
    assert.deepEqual(server.errors, [])
    const dialog = page.getByRole('dialog', {
      name: example.title,
      exact: true,
    })
    const answer = dialog.getByRole('textbox', {
      name: example.input,
      exact: true,
    })
    await answer.fill(example.value)
    await expect(answer).toHaveValue(example.value)
    const action =
      kind === 'numeric-answer' ? phrases[locale].confirm : phrases[locale].save
    await dialog.getByRole('button', { name: action, exact: true }).click()
    await expect.poll(() => server.calls.length).toBe(1)
    await expect(dialog).toBeVisible()
    await expect(answer).toBeDisabled()
    await expect(answer).toHaveValue(example.value)
    const screenshot = () =>
      page.screenshot({ animations: 'disabled', caret: 'hide' })
    const pending = await stableCapture(screenshot)
    server.acknowledge()
    await expect(dialog).toHaveCount(0)
    await expect(
      page.getByRole('heading', { name: phrases[locale].reply, exact: true }),
    ).toBeVisible()
    const accepted = await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
    })
    assert.deepEqual(server.calls, [
      { queryId: example.queryId, selection: 0, text: example.value },
    ])
    assert.deepEqual(server.errors, [])
    return { pending, accepted }
  } catch (error) {
    throw new Error(
      JSON.stringify({
        kind,
        locale,
        viewport: page.viewportSize(),
        errors: server.errors,
        calls: server.calls,
      }),
      { cause: error },
    )
  } finally {
    server.acknowledge()
  }
}

async function runPair(browser, viewport, locale, kind) {
  const images = []
  for (const source of [reference, workspace]) {
    const page = await browser.newPage({
      viewport,
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    try {
      images.push(await sample(page, source, locale, kind))
    } finally {
      await page.close()
    }
  }
  return images
}

const checks = {
  pending: [
    'typed-value-retained',
    'inputs-disabled',
    'one-exact-native-request',
  ],
  accepted: ['previous-dialog-removed', 'native-acknowledgement-visible'],
}
const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(phrases)) {
      for (const viewport of viewports) {
        for (const kind of ['numeric-answer', 'save-score']) {
          const [before, after] = await runPair(browser, viewport, locale, kind)
          for (const [state, actual] of Object.entries(after)) {
            const expected = before[state]
            const key = `${engine}-${locale}-${viewport.width}-${kind}-${state}`
            await writeFile(join(output, key + '-expected.png'), expected)
            await writeFile(join(output, key + '-actual.png'), actual)
            const { changedPixels } = compareStorybookPixels(expected, actual)
            const entry =
              kind === 'numeric-answer'
                ? 'campaign-dialog-form'
                : 'high-score-presentation'
            evidence.push({
              entry,
              engine,
              locale,
              viewport,
              kind,
              state,
              changedPixels,
              assertions: checks[state],
              expectedSha256: hash(expected),
              actualSha256: hash(actual),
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
assert.equal(evidence.length, 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
