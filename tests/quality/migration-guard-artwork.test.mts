import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/shell-fixture.mts'
const ARTWORK = 'work/browser-tests/loading-artwork-e2e.mts'
const REQUIRED =
  "import { required } from '../../src/browser/required-value.mts';"

test.each([
  ["screenCases.find(([name]) => name === 'setup')", 'setup screen'],
  ['data[index]', 'red'],
  ['data[index + 1]', 'green'],
  ['data[index + 2]', 'blue'],
])('preserves the original artwork read of %s', (read, channel) => {
  const source = 'const value = ' + read
  const guarded = 'required(' + read + ", '" + channel + "')"
  const proposal = REQUIRED + 'const value = ' + guarded
  const wrong = proposal.replace(channel + "'", "other'")

  expect(guardedMigrationDifference(source, proposal, ARTWORK)).toBeUndefined()
  expect(guardedMigrationDifference(source, proposal, TARGET)).toBeDefined()
  expect(guardedMigrationDifference(source, wrong, ARTWORK)).toBeDefined()
  expect(
    guardedMigrationDifference(
      'expect(' + read + ').toBe(0)',
      REQUIRED + 'expect(' + guarded + ').toBe(0)',
      ARTWORK,
    ),
  ).toBeDefined()
})
