import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const BEFORE =
  'const balance = () => ({ gold: state.resources[6], movement: state.hero.movement })'
const GUARD = "if (state === undefined) { throw new Error('Missing state') }"
const HEADER = 'const balance = () => { ' + GUARD
const BINDING =
  'const loot = { gold: state.resources[6], movement: state.hero.movement };'
const AFTER = HEADER + ' ' + BINDING + ' return loot }'

test('restores a guarded literal from its single immediate const return', () => {
  expect(guardedMigrationDifference(BEFORE, AFTER)).toBeUndefined()
})

test.each([
  AFTER.replace('[6]', '[5]'),
  AFTER.replace('const loot', 'let loot'),
  AFTER.replace('const loot', 'const extra = run(), loot'),
  AFTER.replace('const loot', 'const {loot}'),
  AFTER.replace('return loot', 'return other'),
  AFTER.replace('return loot', 'return'),
  AFTER.replace('return loot', 'return consume(loot)'),
  AFTER.replace('return loot', 'consume(loot)'),
  AFTER.replace('const loot', 'const state'),
  AFTER.replace('const loot', 'const state').replace(
    'return loot',
    'return state',
  ),
  AFTER.replace('state.hero.movement', 'loot.movement'),
  AFTER.replace('state.hero.movement', 'eval("movement")'),
  AFTER.replace(BINDING, 'const loot = read();'),
  AFTER.replace(BINDING, 'const loot = { gold: state.resources[6] };'),
  AFTER.replace(BINDING, 'consume();'),
  AFTER.replace(BINDING, BINDING + ' consume();'),
  AFTER.replace(GUARD, 'if (state === undefined) { return null }'),
])('rejects a changed return or binding in %s', (candidate) => {
  expect(guardedMigrationDifference(BEFORE, candidate)).toBeDefined()
})

const SELECTED = 'state.units.filter(isEnemy).map(readCount)'
const PROJECTED = 'const balance = () => ' + SELECTED
const CAPTURED = HEADER + ' const counts = ' + SELECTED + '; return counts }'

test('restores a filtered projection with the same callbacks and receiver', () => {
  expect(guardedMigrationDifference(PROJECTED, CAPTURED)).toBeUndefined()
})

test.each([
  CAPTURED.replace(SELECTED, 'state.units'),
  CAPTURED.replace(SELECTED, 'state.units.map(readCount)'),
  CAPTURED.replace('isEnemy', 'isAlly'),
  CAPTURED.replace('readCount', 'readPower'),
  CAPTURED.replace('filter', 'find'),
  CAPTURED.replace('map', 'flatMap'),
  CAPTURED.replace('state.units', 'backup.units'),
  CAPTURED.replace('const counts', 'let counts'),
  CAPTURED.replace('return counts', 'send(counts);return counts'),
  CAPTURED.replace('return counts', 'return counts[0]'),
  CAPTURED.replace('isEnemy', 'counts'),
  CAPTURED.replace('isEnemy', 'eval("isEnemy")'),
])('rejects altered projections in %s', (candidate) => {
  expect(guardedMigrationDifference(PROJECTED, candidate)).toBeDefined()
})

test('refuses a constant without an initializer before comparing projections', () => {
  const absent = CAPTURED.replace(' = ' + SELECTED, '')

  expect(() => guardedMigrationDifference(PROJECTED, absent)).toThrow(
    /must be initialized/,
  )
})
