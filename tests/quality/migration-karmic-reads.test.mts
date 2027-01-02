import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { karmicReadLayout } from './migration-wog-fixtures.mts'

const TARGET = 'work/browser-tests/wog-four-lots-karmic.mts'
const FIXTURE = new URL('./fixtures/karmic-086be281.txt', import.meta.url)
const SOURCE = readFileSync(FIXTURE, 'utf8')
const READS = karmicReadLayout(SOURCE, TARGET, 'heroOpened')

test('moves the original browser predicates without changing their call sites', () => {
  expect(READS).toContain('page.evaluate(heroExperience)')
  expect(READS).toContain('page.waitForFunction(battleOpened)')
  expect(READS).toContain('page.waitForFunction(heroOpened)')
  expect(guardedMigrationDifference(SOURCE, READS, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(SOURCE, SOURCE, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(SOURCE, READS, 'other.mts')).toBeDefined()
  expect(guardedMigrationDifference(SOURCE + ' ', READS, TARGET)).toBeDefined()
})

test.each([
  ['heroWindow.experience', 'heroWindow.level'],
  ['&& goonkMobileState.turn', '|| goonkMobileState.turn'],
  ['waitForFunction(heroOpened)', 'waitForFunction(battleOpened)'],
  ['command(page, 44, 1)', 'command(page, 44, 2)'],
  ['assert.equal(node.type, 5)', ''],
  ['counter.value === 2', 'counter.value >= 1'],
])('rejects changes to %s', (original, revised) => {
  const proposal = READS.replace(original, revised)

  expect(proposal).not.toBe(READS)
  expect(guardedMigrationDifference(SOURCE, proposal, TARGET)).toBeDefined()
})
