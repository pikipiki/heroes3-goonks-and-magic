import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { scenarioLayout } from './migration-scenarios.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

test('preserves the original siege gate calls and their order', () => {
  const target = 'tests/quality/battle-siege.test.mts'
  const digest =
    '966d425450e7c9947f4a25f191b0d42ea565867bd5e08679c1a340050dabc3f1'
  const source = readFileSync(
    new URL('./fixtures/battle-siege.test.txt', import.meta.url),
    'utf8',
  )
  const migrated = readFileSync(
    new URL('./battle-siege.test.mts', import.meta.url),
    'utf8',
  )
  const layout = scenarioLayout(source, target, digest)
  const removed = migrated.replace('paintGateStates(ctx, project)', '')
  const start = migrated.indexOf(
    'paintVerticalFortifications(',
    migrated.indexOf('function paintGateStates'),
  )
  const next = migrated.indexOf('paintVerticalFortifications(', start + 1)
  const last = migrated.indexOf('paintVerticalFortifications(', next + 1)
  const reordered =
    migrated.slice(0, start) +
    migrated.slice(next, last) +
    migrated.slice(start, next) +
    migrated.slice(last)
  const altered = migrated.replace(
    'toHaveBeenCalledTimes(6)',
    'toHaveBeenCalledTimes(5)',
  )

  expect(scenarioLayout(source, target, 'different')).toBe(source)
  expect(guardedMigrationDifference(layout, migrated, target)).toBeUndefined()
  expect(guardedMigrationDifference(layout, removed, target)).toBeDefined()
  expect(guardedMigrationDifference(layout, reordered, target)).toBeDefined()
  expect(guardedMigrationDifference(layout, altered, target)).toBeDefined()
})
