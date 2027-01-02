import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { testSections } from './migration-test-sections.mts'

const TARGET = 'tests/quality/resources.test.mts'
const ORIGINAL = readFileSync(
  new URL('./fixtures/resources-d09a96ca.txt', import.meta.url),
  'utf8',
)
const SPLIT = testSections(ORIGINAL, TARGET, 'checkInitialQuantities(')

test('moves the original descriptors and quantity assertions without rewriting them', () => {
  const unknown = ORIGINAL.replace('150k', '151k')

  expect(testSections(ORIGINAL, 'other.mts', SPLIT)).toBe(ORIGINAL)
  expect(testSections(unknown, TARGET, SPLIT)).toBe(unknown)
  expect(guardedMigrationDifference(ORIGINAL, ORIGINAL, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(ORIGINAL, SPLIT, TARGET)).toBeUndefined()
  expect(SPLIT.match(/expect\(/gu)).toEqual(ORIGINAL.match(/expect\(/gu))
})

test.each([
  ['checkInitialQuantities(container);', ''],
  ['checkDescriptors);', '() => {});'],
  ["toBe('150k')", "toBe('151k')"],
  ["toContain('250')", 'toBeDefined()'],
  ["it('formats", "it.skip('formats"],
  ["it('builds", "it.only('builds"],
  ['image.onerror();', ''],
  ['container.children[6]', 'container.children[2]'],
])('rejects a changed test or assertion at %s', (before, after) => {
  const changed = SPLIT.replace(before, after)

  expect(changed).not.toBe(SPLIT)
  expect(guardedMigrationDifference(ORIGINAL, changed, TARGET)).toBeDefined()
})
