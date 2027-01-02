import { readFileSync } from 'node:fs'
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

test('names only the original banner pickup order and preserves its slot', () => {
  const target = 'work/browser-tests/henchman-banner-transfer.mts'
  const original = readFileSync(
    new URL('./fixtures/banner-transfer-40912025.txt', import.meta.url),
    'utf8',
  )
  const revised = original.replace('command(62, 19)', 'command(62, 20)')
  const draft = namedOrderDraft(original, target)
  const changed = draft.replace(
    'orderCodes.pressArtifact',
    'orderCodes.closeHero',
  )
  const moved = draft.replace('pressArtifact, 19', 'pressArtifact, 20')

  expect(draft).toContain('command(orderCodes.pressArtifact, 19)')
  expect(namedOrderDraft(revised, target)).toBe(revised)
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, changed, target)).toBeDefined()
  expect(guardedMigrationDifference(original, moved, target)).toBeDefined()
})

test('rejects substitutions from other sources in the mobile upgrade journey', () => {
  const target = 'work/browser-tests/mobile-upgrade-e2e.mts'
  const unrelated = readFileSync(
    new URL('./fixtures/banner-transfer-40912025.txt', import.meta.url),
    'utf8',
  )
  const altered = ORIGINAL.replace('command(63)', 'command(55)')

  expect(namedOrderDraft(unrelated, target)).toBe(unrelated)
  expect(namedOrderDraft(altered, target)).toBe(altered)
  expect(guardedMigrationDifference(ORIGINAL, EXPECTED, target)).toBeDefined()
})

test('keeps game methods outside the exact replay fixture unchanged', () => {
  const unrelated = 'await game.command(0)'
  const changed = IMPORT + 'await game.command(orderCodes.cancel)'
  const target = 'work/browser-tests/battle-replay-native-e2e.mts'

  expect(namedOrderDraft(unrelated, TARGET)).toBe(unrelated)
  expect(namedOrderDraft(unrelated, target)).toBe(unrelated)
  expect(guardedMigrationDifference(unrelated, changed, target)).toBeDefined()
})

test('names the three quick battle orders and preserves their arguments', () => {
  const target = 'work/browser-tests/quick-battle-steps.mts'
  const original = readFileSync(
    new URL('./fixtures/quick-battle-a91afbf2.txt', import.meta.url),
    'utf8',
  )
  const revised = original.replace('game.command(29, 3)', 'game.command(29, 4)')
  const draft = namedOrderDraft(original, target)
  const moved = draft.replace('useCheat, 3', 'useCheat, 4')
  const changed = draft.replace('centerOnHero', 'moveHero')

  expect(orderCodes.useCheat).toBe(29)
  expect(orderCodes.centerOnHero).toBe(6)
  expect(orderCodes.moveHero).toBe(2)
  expect(draft).toContain('game.command(orderCodes.useCheat, 3)')
  expect(draft).toContain('game.command(orderCodes.centerOnHero)')
  expect(draft).toContain('game.command(orderCodes.moveHero)')
  expect(namedOrderDraft(revised, target)).toBe(revised)
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, moved, target)).toBeDefined()
  expect(guardedMigrationDifference(original, changed, target)).toBeDefined()
})

test('keeps castle values, guards and engine order arguments bound to the fixture', () => {
  const target = 'work/browser-tests/wog-castle-upgrade-cases.mts'
  const original = readFileSync(
    new URL('./fixtures/castle-upgrade-c2747bda.txt', import.meta.url),
    'utf8',
  )
  const draft = namedOrderDraft(original, target)
  const revised = original.replace('5000', '4999')
  const missing = draft.replace('improvement(hall)', 'hall.improvement')
  const amount = draft.replace('5000', '4999')
  const building = draft.replace(
    'orderCodes.improveBuilding, 12',
    'orderCodes.improveBuilding, 37',
  )

  expect(draft).toContain('improvement(dwelling)')
  expect(namedOrderDraft(revised, target)).not.toContain('required(')
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, missing, target)).toBeDefined()
  expect(guardedMigrationDifference(original, amount, target)).toBeDefined()
  expect(guardedMigrationDifference(original, building, target)).toBeDefined()
})

test('passes only the original confirmation number into the calendar dialog', () => {
  const target = 'work/browser-tests/wog-monster-weeks-cases.mts'
  const original = readFileSync(
    new URL('./fixtures/monster-weeks-ee24efa8.txt', import.meta.url),
    'utf8',
  )
  const draft = namedOrderDraft(original, target)
  const revised = original.replace('Command(1,', 'Command(0,')
  const wrongOrder = draft.replace('orderCodes.confirm', 'orderCodes.cancel')
  const wrongFrame = draft.replace(
    "frame.mode === 'dialog'",
    "frame.mode === 'map'",
  )
  const changed = draft.replace('assert.ok(stock)', '')

  expect(orderCodes.confirm).toBe(1)
  expect(draft).toContain(
    'engine._vcmiMobileCommand(confirmOrder, 0, 0, 0, 0, 0)',
  )
  expect(namedOrderDraft(revised, target)).not.toContain('confirmOrder')
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, wrongOrder, target)).toBeDefined()
  expect(guardedMigrationDifference(original, wrongFrame, target)).toBeDefined()
  expect(guardedMigrationDifference(original, changed, target)).toBeDefined()
})

test('keeps the original resistance with and without the orb', () => {
  const target = 'work/browser-tests/wog-enhanced-secondary-magic-cases.mts'
  const original = readFileSync(
    new URL('./fixtures/secondary-magic-2b3c6102.txt', import.meta.url),
    'utf8',
  )
  const draft = namedOrderDraft(original, target)
  const altered = original.replace('100 : 70', '100 : 71')
  const ordinary = draft.replace('100 : 70', '100 : 71')
  const expert = draft.replace('100 : 70', '99 : 70')
  const orb = draft.replace(
    'orb ? 0 : resistanceWithoutOrb',
    'orb ? 1 : resistanceWithoutOrb',
  )
  const removed = draft.replace(
    'assert.equal(target.magicResistance, orb ? 0 : resistanceWithoutOrb)',
    '',
  )

  expect(draft).toContain('const resistanceWithoutOrb = active ? 100 : 70')
  expect(namedOrderDraft(altered, target)).not.toContain('resistanceWithoutOrb')
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, ordinary, target)).toBeDefined()
  expect(guardedMigrationDifference(original, expert, target)).toBeDefined()
  expect(guardedMigrationDifference(original, orb, target)).toBeDefined()
  expect(guardedMigrationDifference(original, removed, target)).toBeDefined()
})

test('keeps the weekly balances, all skill checks and the dialog order', () => {
  const target = 'work/browser-tests/wog-enhanced-secondary-adventure-cases.mts'
  const original = readFileSync(
    new URL('./fixtures/secondary-adventure-5b2ec3d4.txt', import.meta.url),
    'utf8',
  )
  const draft = namedOrderDraft(original, target)
  const revised = original.replace('dailyGold[1]', 'dailyGold[2]')
  const balance = draft.replace('dailyGold[1]', 'dailyGold[2]')
  const removed = draft.replace('assert(total >= 3 && total <= 6)', '')
  const skill = draft.replace(
    "entry.name === 'Scholar'",
    "entry.name === 'Estates'",
  )
  const order = draft.replace('orderCodes.confirm', 'orderCodes.cancel')

  expect(draft).toContain("required(beforeWeek[index], 'resource')")
  expect(namedOrderDraft(revised, target)).not.toContain('checkEstates(')
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, balance, target)).toBeDefined()
  expect(guardedMigrationDifference(original, removed, target)).toBeDefined()
  expect(guardedMigrationDifference(original, skill, target)).toBeDefined()
  expect(guardedMigrationDifference(original, order, target)).toBeDefined()
})

test('keeps the three ranks and zero for an unknown commander skill', () => {
  const target = 'work/browser-tests/wog-commander-artifacts-cases.mts'
  const original = readFileSync(
    new URL('./fixtures/commander-artifacts-a8bfd174.txt', import.meta.url),
    'utf8',
  )
  const draft = namedOrderDraft(original, target)
  const moved = draft.replace("'Basic', 'Advanced'", "'Advanced', 'Basic'")
  const shifted = draft.replace('indexOf(mastery) + 1', 'indexOf(mastery) + 2')
  const revised = original.replace("'Expert'", "'Master'")

  expect(draft).toContain("const ranks = ['Basic', 'Advanced', 'Expert']")
  expect(namedOrderDraft(revised, target)).not.toContain('const ranks =')
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, moved, target)).toBeDefined()
  expect(guardedMigrationDifference(original, shifted, target)).toBeDefined()
})

test('checks damage on the selected stack only once actions are available', () => {
  const target = 'work/browser-tests/wog-final-advanced-cases.mts'
  const original = readFileSync(
    new URL('./fixtures/final-advanced-d6b181e0.txt', import.meta.url),
    'utf8',
  )
  const draft = namedOrderDraft(original, target)
  const wrongUnit = draft.replace(
    'unit.stackId === stackId',
    'unit.stackId !== stackId',
  )
  const relaxed = draft.replace('remaining < count', 'remaining <= count')
  const ready = draft.replace('if (!ready)', 'if (ready)')
  const revised = original.replace('?.count < count', '?.count <= count')

  expect(draft).toContain('remaining !== undefined && remaining < count')
  expect(namedOrderDraft(revised, target)).not.toContain('const remaining =')
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, wrongUnit, target)).toBeDefined()
  expect(guardedMigrationDifference(original, relaxed, target)).toBeDefined()
  expect(guardedMigrationDifference(original, ready, target)).toBeDefined()
})

test('keeps preferred mastery, fallback choices and the two profiles in order', () => {
  const target = 'work/browser-tests/wog-advanced-class-progression-cases.mts'
  const original = readFileSync(
    new URL('./fixtures/advanced-class-887a5bd3.txt', import.meta.url),
    'utf8',
  )
  const draft = namedOrderDraft(original, target)
  const wrongPriority = draft.replace(
    'let skill = desired',
    'let skill = preferred',
  )
  const lostFirst = draft.replace('skill < 0', 'skill <= 0')
  const wrongProfile = draft.replace("'mage'", "'adventurer'")
  const changed = original.replace("'mage'", "'warrior'")

  expect(draft).toContain('let skill = desired')
  expect(draft).toContain('orderCodes.confirm')
  expect(namedOrderDraft(changed, target)).not.toContain('let skill = desired')
  expect(guardedMigrationDifference(original, draft, target)).toBeUndefined()
  expect(
    guardedMigrationDifference(original, wrongPriority, target),
  ).toBeDefined()
  expect(guardedMigrationDifference(original, lostFirst, target)).toBeDefined()
  expect(
    guardedMigrationDifference(original, wrongProfile, target),
  ).toBeDefined()
})
