import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { campaignReadLayout } from './migration-guard-layouts.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'tests/era-original-campaigns.test.mts'
const ORIGINAL = readFileSync(
  new URL('./fixtures/original-campaigns-27a46947.txt', import.meta.url),
  'utf8',
)
const CHECKED = readFileSync(
  new URL('../era-original-campaigns.test.mts', import.meta.url),
  'utf8',
)

test('preserves ordered campaign sources and the damaged checksum assertion', () => {
  expect(guardedMigrationDifference(ORIGINAL, CHECKED, TARGET)).toBeUndefined()
  expect(campaignReadLayout(ORIGINAL, TARGET, ORIGINAL)).toBe(ORIGINAL)
  expect(campaignReadLayout(ORIGINAL, 'other.mts', CHECKED)).toBe(ORIGINAL)

  const altered = ORIGINAL.replace('parsed, 133', 'parsed, 132')

  expect(campaignReadLayout(altered, TARGET, CHECKED)).toBe(altered)
})

test.each([
  ['index - 1', 'index + 1'],
  ['directory + 16', 'directory + 15'],
  ['^= 1', '^= 0'],
  ['parsed, 133', 'parsed, 132'],
  ['assert.throws', 'assert.doesNotThrow'],
  ['required-value.mts', 'replacement.mts'],
  ['test(', 'test.skip('],
])('rejects a change to %s in the migrated campaign test', (before, after) => {
  const changed = CHECKED.replace(before, after)

  expect(changed).not.toBe(CHECKED)
  expect(guardedMigrationDifference(ORIGINAL, changed, TARGET)).toBeDefined()
})
