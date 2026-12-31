import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'tests/mapped-values.test.mts'
const VALUES = '[entry.name,entry.service.chance ?? entry.service.modifier]'
const CHECK =
  "if(entry.service === undefined){throw new Error('Missing service')}"
const SOURCE =
  "import assert from 'node:assert/strict'; assert.deepEqual(rows.map(entry=>" +
  VALUES +
  '),expected)'
const CHECKED = SOURCE.replace(VALUES, '{' + CHECK + 'return ' + VALUES + '}')

test('preserves both projected fields and the expected value', () => {
  expect(guardedMigrationDifference(SOURCE, CHECKED, TARGET)).toBeUndefined()
})

test.each([
  ['entry.service === undefined', 'entry === undefined'],
  ['entry.service === undefined', 'entry?.service === undefined'],
  ['entry.service === undefined', 'other.service === undefined'],
  ['entry.service === undefined', 'entry.service === null'],
  ['entry.service === undefined', 'entry.other === undefined'],
  ['entry.service === undefined', 'entry.service !== undefined'],
  ['entry.service === undefined', 'entry.service'],
  ['entry.service.chance', 'entry.service.limit'],
  ['entry.name', 'entry.id'],
  ['expected', 'other'],
  ['throw new Error', 'return new Error'],
])('rejects changed checks or observations %s to %s', (before, after) => {
  expect(
    guardedMigrationDifference(SOURCE, CHECKED.replace(before, after), TARGET),
  ).toBeDefined()
})

test.each([
  '[]',
  '[entry.name]',
  '[entry.name,entry.service.chance ?? entry.service.modifier,entry.id]',
  '[call(),entry.service.chance ?? entry.service.modifier]',
  '[entry.name,entry.service.chance]',
  '[entry.name,entry.service.chance || entry.service.modifier]',
  '[entry.name,entry.service?.chance ?? entry.service.modifier]',
  '[entry.name,entry.service.chance ?? other.service.modifier]',
  '[entry.name,entry.service.chance ?? fallback()]',
  'entry',
])('rejects a guard in an unsupported projection %s', (projection) => {
  const original = SOURCE.replace(VALUES, projection)
  const guarded = CHECKED.replace(VALUES, projection)

  expect(guardedMigrationDifference(original, guarded, TARGET)).toBeDefined()
})

test.each([
  ['.map(', '.filter('],
  ['assert.deepEqual', 'assert.notDeepEqual'],
  ['node:assert/strict', './untrusted.mjs'],
  ['entry=>', '(entry={})=>'],
])(
  'requires a direct strict assertion and a simple parameter %s to %s',
  (before, after) => {
    expect(
      guardedMigrationDifference(
        SOURCE.replace(before, after),
        CHECKED.replace(before, after),
        TARGET,
      ),
    ).toBeDefined()
  },
)

test('rejects a guard followed by an empty return', () => {
  const empty = CHECKED.replace(VALUES, '')

  expect(guardedMigrationDifference(SOURCE, empty, TARGET)).toBeDefined()
})
