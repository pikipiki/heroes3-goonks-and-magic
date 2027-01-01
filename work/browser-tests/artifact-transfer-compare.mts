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
import { request, setup, words } from './artifact-transfer-fixture.mts'
import { launchForCapture } from './stable-capture.mts'

import type { Browser, Page, Locator } from 'playwright-core'
import type { ScreenViewport } from './qualify-screen-capture.types.mts'
import type {
  InteractionLocale,
  TransferStage,
  TransferSample,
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

const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const visualStages: TransferStage[] = [
  'deselected',
  'pending',
  'refused',
  'confirmed',
]

const hash = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

async function stableCapture(page: Page): Promise<Buffer> {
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

async function capture(
  browser: Browser,
  source: string,
  viewport: ScreenViewport,
  locale: InteractionLocale,
): Promise<TransferSample> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const fixture = await setup(page, source, locale)
  const names = words[locale]
  try {
    const recipient = page.getByRole('button', {
      name: names.destination,
      exact: true,
    })

    const belonging = (hero: string): Locator =>
      page.getByRole('button', { name: hero + ', ' + names.item, exact: true })

    const original = belonging('Sylvia')
    const transferred = belonging('Christian')
    const confirm = page.getByRole('button', {
      name: names.confirm,
      exact: true,
    })

    const selectDestination = async (): Promise<void> => {
      await original.tap()
      await expect(
        page.getByRole('button', { name: 'Christian, ' + names.blocker }),
      ).toBeDisabled()
      await recipient.tap()
      await expect(confirm).toBeEnabled()
    }

    await selectDestination()
    await page.getByRole('button', { name: names.reset, exact: true }).tap()
    await expect(recipient).toHaveCount(0)
    assert.deepEqual(fixture.requests, [])
    const deselected = await stableCapture(page)

    await selectDestination()
    await confirm.tap()
    await expect.poll(() => fixture.requests.length).toBe(1)
    await expect(
      page.getByRole('button', { name: names.pending, exact: true }),
    ).toBeDisabled()
    await expect(original).toBeDisabled()
    const pending = await stableCapture(page)
    fixture.acknowledge('refused')
    await page.clock.fastForward(8001)
    await expect(page.getByText(names.refused, { exact: true })).toBeVisible()
    await expect(confirm).toBeEnabled()
    await expect(original).toBeEnabled()
    await expect(transferred).toHaveCount(0)
    const refused = await stableCapture(page)

    await confirm.tap()
    await expect.poll(() => fixture.requests.length).toBe(2)
    fixture.acknowledge('confirmed')
    await expect(page.getByText(names.confirmed, { exact: true })).toBeVisible()
    await expect(original).toHaveCount(0)
    await expect(transferred).toBeEnabled()
    const confirmed = await stableCapture(page)
    assert.deepEqual(fixture.requests, [request, request])
    assert.deepEqual(fixture.errors, [])

    return {
      deselected,
      pending,
      refused,
      confirmed,
      requests: fixture.requests,
    }
  } catch (error) {
    throw new Error(
      JSON.stringify({
        source,
        viewport,
        locale,
        errors: fixture.errors,
        requests: fixture.requests,
      }),
      { cause: error },
    )
  } finally {
    await page.close()
  }
}

const evidence = []
const contracts = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en'] satisfies InteractionLocale[]) {
      for (const viewport of viewports) {
        const previous = await capture(browser, reference, viewport, locale)
        const current = await capture(browser, workspace, viewport, locale)
        contracts.push({
          engine,
          locale,
          viewport,
          expected: previous.requests,
          actual: current.requests,
        })
        for (const stage of visualStages) {
          const key = `${engine}-${locale}-${viewport.width}-${stage}`
          await writeFile(join(output, key + '-expected.png'), previous[stage])
          await writeFile(join(output, key + '-actual.png'), current[stage])
          evidence.push({
            engine,
            locale,
            viewport,
            stage,
            changedPixels: compareStorybookPixels(
              previous[stage],
              current[stage],
            ).changedPixels,
            expectedSha256: hash(previous[stage]),
            actualSha256: hash(current[stage]),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}

await writeFile(
  join(output, 'comparisons.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
await writeFile(
  join(output, 'contracts.json'),
  JSON.stringify(contracts, null, 2) + '\n',
)
assert.equal(evidence.length, 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
