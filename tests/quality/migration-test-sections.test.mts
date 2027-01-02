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

test('checks storage fixtures against the original test and all its expectations', () => {
  const original = readFileSync(
    new URL('./fixtures/persistence-414045b0.txt', import.meta.url),
    'utf8',
  )
  const target = 'tests/quality/runtime-persistence.test.mts'
  const updated = testSections(original, target, '')
  const changed = original.replace('disk full', 'disk unavailable')
  const weakened = updated.replace('toHaveLength(40)', 'toHaveLength(39)')

  expect(testSections(changed, target, '')).toBe(changed)
  expect(updated).not.toBe(original)
  expect(updated.match(/expect\(/gu)).toEqual(original.match(/expect\(/gu))
  expect(guardedMigrationDifference(original, updated, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, weakened, target)).toBeDefined()
})

test('keeps the original timer triggers, cancellation and weak references', () => {
  const original = readFileSync(
    new URL('./fixtures/timed-wait-e58e52d9.txt', import.meta.url),
    'utf8',
  )
  const target = 'tests/quality/timed-wait.test.mts'
  const updated = testSections(original, target, '')
  const changed = original.replace('wait.cancel()', 'wait.finished')
  const weakened = updated.replace('wait.cancel()', 'wait.finished')

  expect(testSections(changed, target, '')).toBe(changed)
  expect(updated).not.toBe(original)
  expect(updated.match(/expect\(/gu)).toEqual(original.match(/expect\(/gu))
  expect(guardedMigrationDifference(original, updated, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, weakened, target)).toBeDefined()
})
