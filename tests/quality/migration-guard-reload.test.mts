import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/offline-game-native-e2e.mts'
const PREFIX = "import assert from 'node:assert/strict';"
const READ = 'const response = await page.reload()'
const WAIT = 'await menu(page).waitFor()'
const OBSERVE = "assert(response.fromServiceWorker(), 'kept')"
const GUARD = "if (response === null) { throw new Error('Missing response') }"
const BODY = [READ, WAIT, OBSERVE].join('\n')
const RETRY = 'await expect(async () => {\n' + BODY + '\n}).toPass()'
const ORIGINAL = PREFIX + RETRY
const CHECKED = ORIGINAL.replace(OBSERVE, GUARD + '\n' + OBSERVE)

test('allows an explicit null failure immediately before the same observation', () => {
  expect(guardedMigrationDifference(ORIGINAL, CHECKED, TARGET)).toBeUndefined()
  expect(
    guardedMigrationDifference(ORIGINAL, CHECKED, 'tests/other.mts'),
  ).toBeDefined()
})

test.each([
  ['response === null', 'response !== null'],
  ['response === null', 'response === undefined'],
  ['throw new Error', 'return new Error'],
  ['fromServiceWorker()', 'ok()'],
  ["'kept'", "'ignored'"],
  [OBSERVE, ''],
  ['.toPass()', '.not.toPass()'],
  [WAIT, ''],
])('rejects a changed guard or assertion %s to %s', (before, after) => {
  expect(
    guardedMigrationDifference(
      ORIGINAL,
      CHECKED.replace(before, after),
      TARGET,
    ),
  ).toBeDefined()
})

test.each([
  [READ, 'let response = await page.reload()'],
  [WAIT, 'await other()'],
  [OBSERVE, 'assert(response.ok())'],
  [OBSERVE, 'assert.ok(response.fromServiceWorker())'],
  [OBSERVE, 'return response.fromServiceWorker()'],
  [OBSERVE, 'assert(response.fromServiceWorker())\nother()'],
  [PREFIX, ''],
  ['async () =>', 'async function()'],
  ['expect(async', 'expect(other, async'],
  ['expect(async', 'assert(async'],
  ['.toPass()', '.rejects()'],
  ['.toPass()', '.toPass'],
  ['await expect', 'void expect'],
  ['await expect', 'expect'],
])(
  'restricts guard removal to the trusted reload sequence %s / %s',
  (before, after) => {
    const prior = ORIGINAL.replace(before, after)
    const candidate = CHECKED.replace(before, after)

    expect(guardedMigrationDifference(prior, candidate, TARGET)).toBeDefined()
  },
)

const ROOM = 'work/browser-tests/online-room-rail-e2e.mts'
const IMPORT_EXPECT =
  "import { expect } from '../../tests/quality/node_modules/playwright/test.mjs';"
const LAYOUT =
  IMPORT_EXPECT +
  `await expect(async () => {
    const [first, second, above, name] = [
      await main.boundingBox(),
      await more.boundingBox(),
      await title.boundingBox(),
      await account.boundingBox(),
    ]
    for (const box of [first, second])
      expect(Math.round(box.height), place).toBe(48)
    if (viewport.width < viewport.height) return
    expect(first.y, place).toBeGreaterThanOrEqual(above.y + above.height)
    expect(first.y, place).toBeGreaterThanOrEqual(name.y + name.height)
    expect(second.y, place).toBeGreaterThanOrEqual(first.y + first.height)
  }).toPass({ timeout: 5000 })`
const WITH_BOUNDS = LAYOUT.replace(
  'for (const box',
  "if(first === null || second === null){throw new Error('Missing action bounds')} for (const box",
)
  .replace(
    'expect(first.y',
    "if(above === null){throw new Error('Missing heading bounds')} expect(first.y",
  )
  .replace(
    'expect(first.y, place).toBeGreaterThanOrEqual(name',
    "if(name === null){throw new Error('Missing account bounds')} expect(first.y, place).toBeGreaterThanOrEqual(name",
  )

test('only narrows room measurements in the original retry', () => {
  expect(guardedMigrationDifference(LAYOUT, WITH_BOUNDS, ROOM)).toBeUndefined()
  expect(guardedMigrationDifference(LAYOUT, WITH_BOUNDS, TARGET)).toBeDefined()
})

test.each([
  ['first === null', 'first !== null'],
  ['name === null', 'above === null'],
  ['throw new Error', 'return new Error'],
  ['toBe(48)', 'toBe(47)'],
  ['5000', '9000'],
  ['toPass', 'not.toPass'],
  ['playwright/test.mjs', 'fake.mjs'],
  ['if (viewport.width < viewport.height) return', ''],
  ['await title.boundingBox()', 'await account.boundingBox()'],
])('rejects altered room observation %s', (before, after) => {
  const proposed = WITH_BOUNDS.replace(before, after)

  expect(guardedMigrationDifference(LAYOUT, proposed, ROOM)).toBeDefined()
  expect(
    guardedMigrationDifference(LAYOUT.replace(before, after), proposed, ROOM),
  ).toBeDefined()
})

const PHONE = 'work/browser-tests/tight-phone-layouts-e2e.mts'
const BROWSER_EXPECT =
  "import {expect} from '../../tests/quality/node_modules/playwright/test.mjs';"
const REQUIRED =
  "import {required} from '../../src/browser/required-value.mts';"
const POLL =
  'await expect.poll(async () => (await price.boundingBox()).height, {message:place}).toBeLessThanOrEqual(24)'
const PRICE = BROWSER_EXPECT + POLL
const SAFE_PRICE =
  REQUIRED +
  PRICE.replace(
    '(await price.boundingBox())',
    "required(await price.boundingBox(), 'price bounds')",
  )
const ACTION =
  BROWSER_EXPECT +
  `await expect(async () => {
  const box = await action.boundingBox()
  expect(Math.min(box.width, box.height), place).toBeGreaterThanOrEqual(48)
}).toPass({timeout:5000})`
const SAFE_ACTION = ACTION.replace(
  'expect(Math.min',
  "if(box === null){throw new Error('Missing action bounds')} expect(Math.min",
)

test('keeps the awaited measurement inside its price poll', () => {
  expect(guardedMigrationDifference(PRICE, SAFE_PRICE, PHONE)).toBeUndefined()
  expect(guardedMigrationDifference(PRICE, SAFE_PRICE, ROOM)).toBeDefined()
  expect(
    guardedMigrationDifference(
      PRICE.replace('(await price.boundingBox())', 'await price.boundingBox()'),
      SAFE_PRICE,
      PHONE,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(PRICE, SAFE_PRICE.replace('24)', '25)'), PHONE),
  ).toBeDefined()
})

test('keeps action bounds inside the original Playwright retry', () => {
  expect(guardedMigrationDifference(ACTION, SAFE_ACTION, PHONE)).toBeUndefined()
  expect(
    guardedMigrationDifference(
      ACTION,
      SAFE_ACTION.replace('5000', '6000'),
      PHONE,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      ACTION,
      SAFE_ACTION.replace('box === null', 'box !== null'),
      PHONE,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      ACTION,
      SAFE_ACTION.replace('throw new Error', 'return new Error'),
      PHONE,
    ),
  ).toBeDefined()
})
