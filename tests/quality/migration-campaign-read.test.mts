import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { campaignReadLayout } from './migration-guard-layouts.mts'
import { requireFixture } from './node-fixture.mts'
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

test.each([
  ['removal-batch', 'slice(1, 15)', 'slice(1, 14)'],
  ['removal-batch', 'rocks.length, 8', 'rocks.length, 7'],
  ['removal-batch', 'e.status === 2', 'e.status !== 2'],
  ['removal-batch', 'assert.throws', 'assert.doesNotThrow'],
  ['removal-batch', 'coverage.slice(0, 2)', 'coverage.slice(0, 1)'],
  ['removal-batch', 'removalRock', 'removalProgram'],
  ['native-registry', 'entry.enabled', '!entry.enabled'],
  ['native-registry', 'entry.scenarioMember', 'entry.id'],
  ['native-registry', 'entry.sourceArchiveSha256', 'entry.programSha256'],
  ['native-registry', 'keepDisabled', 'enabled'],
  ['native-registry', 'campaignBundle', 'campaignActivation'],
])('preserves %s at %s', (suite, operation, replacement) => {
  const filename = 'era-campaign-' + suite + '.test'
  const target = 'tests/' + filename + '.mts'
  const original = readFileSync(
    new URL('./fixtures/' + filename + '.txt', import.meta.url),
    'utf8',
  )
  const migrated = readFileSync(
    new URL('../' + filename + '.mts', import.meta.url),
    'utf8',
  )
  const altered = migrated.replace(operation, replacement)

  expect(altered).not.toBe(migrated)
  expect(guardedMigrationDifference(original, migrated, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, altered, target)).toBeDefined()
  expect(
    guardedMigrationDifference(original + ' ', migrated, target),
  ).toBeDefined()
  expect(guardedMigrationDifference(original, original, target)).toBeUndefined()
})

test('keeps the original campaign data and rejects malformed inputs', () => {
  const position = [29, 58, 0]
  const archive = {
    sha256: 'digest',
    originalMessages: ['first'],
    metadata: true,
  }

  expect(requireFixture(position, 'removalPosition')).toBe(position)
  expect(requireFixture(archive, 'campaignBundle')).toBe(archive)
  expect(() => requireFixture([29, 58], 'removalPosition')).toThrow()
  expect(() =>
    requireFixture({ ...archive, originalMessages: [42] }, 'campaignBundle'),
  ).toThrow()
  expect(() =>
    requireFixture({ keepDisabled: 1 }, 'campaignActivation'),
  ).toThrow()
  expect(() =>
    requireFixture(
      { x: 1, y: 2, l: 0, template: { mask: [1] } },
      'removalRock',
    ),
  ).toThrow()
})
