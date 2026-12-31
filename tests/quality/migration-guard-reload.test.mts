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
