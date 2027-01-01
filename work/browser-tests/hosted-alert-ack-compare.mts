import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import {
  endpoint,
  origin,
  serveHostedGame,
  subscription,
} from './hosted-alert-ack-fixture.mts'
import { launchForCapture } from './stable-capture.mts'
import { settledCapture } from './settled-capture.mts'

import type { Browser, Page, Locator, Request } from 'playwright-core'
import type { ScreenViewport } from './qualify-screen-capture.types.mts'
import type {
  AlertLabels,
  AlertComparison,
  AlertFailure,
} from './hosted-alert-ack-compare.types.mts'

const [workspace, reference, output] = process.argv.slice(2)
if (output === undefined) {
  throw new Error('Missing output')
}

const labels: Readonly<Record<string, AlertLabels>> = {
  fr: {
    library: 'Mes parties (1)',
    details: 'Code personnel et alertes',
    toggle: 'Alertes de tour',
    ack: 'Alertes activées pour cette place.',
  },
  en: {
    library: 'My games (1)',
    details: 'Personal code and alerts',
    toggle: 'Turn alerts',
    ack: 'Alerts enabled for this seat.',
  },
}
const viewports = [
  { width: 360, height: 640 },
  { width: 844, height: 390 },
]

const digest = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

const isUpdate = (request: Request): boolean =>
  request.url() === endpoint && request.method() === 'PUT'

async function openPersonalDetails(
  page: Page,
  strings: AlertLabels,
): Promise<Locator> {
  await page.goto(origin)
  const main = page.getByRole('main', { name: 'Hosted fixture' })
  await main.getByRole('button', { name: strings.library, exact: true }).click()
  await main.getByRole('button', { name: /Dragon Pass/ }).click()
  await main.getByRole('heading', { name: /Dragon Pass/ }).waitFor()
  await main.getByRole('button', { name: strings.details, exact: true }).click()

  return main
}

async function acknowledgeAlerts(
  page: Page,
  main: Locator,
  strings: AlertLabels,
  language: string,
  release: () => void,
): Promise<void> {
  const toggle = main.getByRole('switch', { name: strings.toggle, exact: true })
  const ack = main.getByText(strings.ack, { exact: true })
  await expect(toggle).not.toBeChecked()
  const update = page.waitForRequest(isUpdate, { timeout: 5000 })
  await toggle.press('Enter')
  const sent = await update
  assert.deepEqual(sent.postDataJSON(), { subscription, language })
  await expect(toggle).not.toBeChecked()
  await expect(ack).toHaveCount(0)
  await toggle.press('Enter')
  const reply = page.waitForResponse(
    (response) => isUpdate(response.request()),
    { timeout: 5000 },
  )
  release()
  assert.equal((await reply).status(), 200)
  await expect(toggle).toBeChecked()
  await expect(ack).toBeVisible()
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveCSS('outline-style', 'solid')
  await toggle.blur()
  await expect(toggle).not.toBeFocused()
  await ack.scrollIntoViewIfNeeded()
  await expect(ack).toBeInViewport()
  await expect(main.getByRole('heading', { name: /Dragon Pass/ })).toBeVisible()
}

async function capture(
  browser: Browser,
  language: string,
  viewport: ScreenViewport,
  source: string,
): Promise<Buffer | undefined> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(7500)
  const release = Promise.withResolvers<void>()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    const requests = await serveHostedGame(
      page,
      language,
      source,
      release.promise,
    )
    const strings = labels[language]
    if (strings === undefined) {
      throw new Error('Missing strings')
    }

    const main = await openPersonalDetails(page, strings)
    await settledCapture(page)
    await acknowledgeAlerts(page, main, strings, language, release.resolve)
    assert.deepEqual(requests, [
      { method: 'PUT', body: { subscription, language } },
    ])
    assert.deepEqual(errors, [])
    await page.mouse.move(0, 0)

    return await settledCapture(page)
  } finally {
    release.resolve()
    await page.close()
  }
}

const outcomes: AlertComparison[] = []
const failures: AlertFailure[] = []

async function compareCase(
  browser: Browser,
  name: string,
  language: string,
  viewport: ScreenViewport,
): Promise<void> {
  if (workspace === undefined) {
    throw new Error('Missing workspace')
  }

  if (reference === undefined) {
    throw new Error('Missing reference')
  }

  if (output === undefined) {
    throw new Error('Missing output')
  }

  if (labels[language] === undefined) {
    throw new Error('Missing labels[language]')
  }

  const expected = await capture(browser, language, viewport, reference)
  const actual = await capture(browser, language, viewport, workspace)
  if (expected === undefined) {
    throw new Error('Missing expected')
  }

  if (actual === undefined) {
    throw new Error('Missing actual')
  }

  await writeFile(path.join(output, name + '-expected.png'), expected)
  await writeFile(path.join(output, name + '-actual.png'), actual)
  const { changedPixels } = compareStorybookPixels(expected, actual)
  outcomes.push({
    name,
    changedPixels,
    confirmation: labels[language].ack,
    expectedSha256: digest(expected),
    actualSha256: digest(actual),
  })
}

await mkdir(output, { recursive: true })
for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const language of Object.keys(labels)) {
      for (const viewport of viewports) {
        const name = [browserName, language, viewport.width].join('-')
        await compareCase(browser, name, language, viewport).catch((error) =>
          failures.push({ name, error: String(error) }),
        )
      }
    }
  } finally {
    await browser.close()
  }
}

await writeFile(
  path.join(output, 'comparison.json'),
  JSON.stringify({ outcomes, failures }, null, 2) + '\n',
)
assert.deepEqual(failures, [])
assert.equal(outcomes.length, 8)
assert.ok(outcomes.every(({ changedPixels }) => changedPixels === 0))
