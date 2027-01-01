import { expect, test } from 'vitest'

import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import { namedOrderDraft } from './migration-named-orders.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/wog-henchman-magic-cases.mts'
const ORIGINAL =
  'await command(63); await command(3, 5, payload); assert.equal(result, 3)'
const IMPORT =
  "import { orderCodes } from '../../src/browser/engine/order-codes.mts'\n"
const EXPECTED =
  IMPORT +
  'await command(orderCodes.closeHero); await command(orderCodes.endTurn, 5, payload); assert.equal(result, 3)'

test('uses a unique order name with the original code and leaves payloads and assertions intact', () => {
  const values = Object.values(orderCodes)
  const distinct = new Set(values)
  const result = namedOrderDraft(ORIGINAL, TARGET)

  expect(distinct.size).toBe(values.length)
  expect(orderCodes.closeHero).toBe(63)
  expect(orderCodes.endTurn).toBe(3)
  expect(result).toBe(EXPECTED)
  expect(guardedMigrationDifference(ORIGINAL, result, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(ORIGINAL, ORIGINAL, TARGET)).toBeUndefined()
  expect(namedOrderDraft(ORIGINAL, 'work/browser-tests/not-wog.mts')).toBe(
    ORIGINAL,
  )
})

test.each([
  'const orderCodes = {}; command(3)',
  'const order\\u0043odes = {}; command(3)',
  'command(3);command(999999)',
  'command(); command(code); command?.(3); controller.command(3); send(3)',
])('does not rewrite an ambiguous or unsupported source %s', (source) => {
  expect(namedOrderDraft(source, TARGET)).toBe(source)
})

test.each([
  EXPECTED.replace('closeHero', 'endTurn'),
  EXPECTED.replace('3)', '4)'),
  EXPECTED.replace('5, payload', 'payload, 5'),
  EXPECTED.replace('orderCodes.endTurn', '3'),
  EXPECTED.replace('../../src/browser/engine/order-codes.mts', './other.mts'),
  EXPECTED.replace('await command(orderCodes.closeHero);', ''),
  EXPECTED.replace('assert.equal(result, 3)', ''),
])('rejects altered engine actions or checks in %s', (candidate) => {
  expect(guardedMigrationDifference(ORIGINAL, candidate, TARGET)).toBeDefined()
})
