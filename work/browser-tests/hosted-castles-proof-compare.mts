import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { launchForCapture } from './stable-capture.mts'
import { setup } from './hosted-castles-proof-fixture.mts'
import { playCase } from './hosted-castles-proof-scenarios.mts'

import type { Browser, Page } from 'playwright-core'
import type { ScreenViewport } from './qualify-screen-capture.types.mts'
import type {
  InteractionLocale,
  CastleSample,
  CaptureKey,
  CaptureComparison,
} from './interaction-comparison.types.mts'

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

const portrait = [
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
]
const viewports = [
  ...portrait,
  { width: 716, height: 279 },
  { width: 1180, height: 820 },
]
const kind = 'hosted-castles'

const hash = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

async function stableCapture(page: Page): Promise<Buffer> {
  await page.mouse.move(-1, -1)
  let retained: Buffer | undefined
  await expect
    .poll(async () => {
      const bytes = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      if (retained?.equals(bytes)) return true

      retained = bytes

      return false
    })
    .toBe(true)
  if (retained === undefined) {
    throw new Error('Missing capture')
  }

  return retained
}

async function sample(
  browser: Browser,
  source: string,
  kind: string,
  locale: InteractionLocale,
  viewport: ScreenViewport,
): Promise<CastleSample> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const bridge = await setup(page, source, locale)
  try {
    const images = await playCase(page, locale, bridge, () =>
      stableCapture(page),
    )
    assert.deepEqual(bridge.errors, [])

    return {
      images,
      contract: {
        queries: bridge.queries,
        requests: bridge.requests,
        receipt: 'ready-to-launch',
      },
    }
  } catch (error) {
    throw new Error(
      JSON.stringify({
        kind,
        locale,
        viewport,
        source,
        requests: bridge.requests,
        errors: bridge.errors,
        headings: await page.getByRole('heading').allTextContents(),
        buttons: await page.getByRole('button').allTextContents(),
      }),
      { cause: error },
    )
  } finally {
    bridge.acknowledge()
    await page.close()
  }
}

async function record(
  key: CaptureKey,
  before: CastleSample,
  after: CastleSample,
): Promise<CaptureComparison> {
  const expected = before.images[key.stage]
  const actual = after.images[key.stage]
  if (output === undefined) {
    throw new Error('Missing output')
  }

  if (expected === undefined) {
    throw new Error('Missing reference')
  }

  if (actual === undefined) {
    throw new Error('Missing capture')
  }

  const name = `${key.kind}-${key.engine}-${key.locale}-${key.viewport.width}-${key.stage}`
  await writeFile(join(output, name + '-expected.png'), expected)
  await writeFile(join(output, name + '-actual.png'), actual)

  return {
    ...key,
    changedPixels: compareStorybookPixels(expected, actual).changedPixels,
    expectedSha256: hash(expected),
    actualSha256: hash(actual),
  }
}

const visuals = []
const interactions = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en'] satisfies InteractionLocale[]) {
      for (const viewport of viewports) {
        const key = { kind, engine, locale, viewport }
        const before = await sample(browser, reference, kind, locale, viewport)
        const after = await sample(browser, workspace, kind, locale, viewport)
        interactions.push({
          ...key,
          before: before.contract,
          after: after.contract,
        })
        for (const stage of Object.keys(after.images)) {
          visuals.push(await record({ ...key, stage }, before, after))
        }
      }
    }
  } finally {
    await browser.close()
  }
}

await writeFile(
  join(output, 'comparisons.json'),
  JSON.stringify(visuals, null, 2) + '\n',
)
await writeFile(
  join(output, 'contracts.json'),
  JSON.stringify(interactions, null, 2) + '\n',
)
assert.equal(visuals.length, 48)
assert.equal(interactions.length, 16)
assert.ok(visuals.every(({ changedPixels }) => changedPixels === 0))
