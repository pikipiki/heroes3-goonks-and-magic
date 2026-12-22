import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { launchForCapture } from './stable-capture.mjs'
import { setup } from './game-menu-ownership-fixture.mjs'
import { playInGame, playMainMenu } from './game-menu-ownership-cases.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const portrait = [
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
]
const viewports = [
  ...portrait,
  { width: 716, height: 279 },
  { width: 1180, height: 820 },
]
const states = {
  map: {
    mode: 'map',
    day: 1,
    turn: true,
    heroName: 'Sylvia',
    autosaveAllowed: true,
    cheatsAllowed: true,
    mapSettings: { moveTime: 150, enemyMoveTime: 150 },
  },
  menu: { mode: 'menu', cheatsAllowed: false },
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function stableCapture(page) {
  await page.mouse.move(-1, -1)
  let retained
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
  return retained
}

async function sample(browser, source, kind, locale, viewport) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = await setup(page, source, locale, states[kind])
  try {
    const play = kind === 'map' ? playInGame : playMainMenu
    const images = await play(page, () => stableCapture(page))
    assert.deepEqual(errors, [])
    return { images }
  } catch (error) {
    throw new Error(
      JSON.stringify({
        kind,
        locale,
        viewport,
        source,
        errors,
        headings: await page.getByRole('heading').allTextContents(),
        buttons: await page.getByRole('button').allTextContents(),
      }),
      { cause: error },
    )
  } finally {
    await page.close()
  }
}

async function record(key, before, after) {
  const expected = before.images[key.stage]
  const actual = after.images[key.stage]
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

for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en']) {
      for (const viewport of viewports) {
        for (const kind of Object.keys(states)) {
          const key = { kind, engine, locale, viewport }
          const before = await sample(
            browser,
            reference,
            kind,
            locale,
            viewport,
          )
          const after = await sample(browser, workspace, kind, locale, viewport)
          for (const stage of Object.keys(after.images))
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
assert.equal(visuals.length, 112)
assert.ok(visuals.every(({ changedPixels }) => changedPixels === 0))
