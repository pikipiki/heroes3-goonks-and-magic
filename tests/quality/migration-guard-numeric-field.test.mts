import { expect, test } from 'vitest'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'tests/quality/hero-exchange-viewport.dom.test.mts'
const ASSERTIONS = "import {expect} from 'vitest';"
const GUARD = "import {required} from '../../src/browser/required-value.mts';"
const READ = "const amountField = required(player.amount(), 'amountField');"
const ORIGINAL = 'expect(Number(player.amount().value)).toBeGreaterThan(0)'
const CHECKED = 'expect(Number(amountField.value)).toBeGreaterThan(0)'

function difference(
  original: string,
  checked: string,
  prefix = '',
): string | undefined {
  const source = ASSERTIONS + prefix + original
  const proposed = ASSERTIONS + GUARD + prefix + READ + checked

  return guardedMigrationDifference(source, proposed, TARGET)
}

test('retains the first numeric field read and the exact comparison', () => {
  expect(difference(ORIGINAL, CHECKED)).toBeUndefined()
  expect(difference(ORIGINAL, CHECKED.replace('(0)', '(1)'))).toBeDefined()
  expect(difference(ORIGINAL, CHECKED.replace('.value', '.name'))).toBeDefined()
  expect(
    difference(ORIGINAL, CHECKED.replace('Number', 'parseInt')),
  ).toBeDefined()
})

test.each([
  'const Number = replacement;',
  'globalThis.Number = replacement;',
  'function calculate(Number) { return Number }',
])('rejects a shadowed or reassigned Number with %s', (prefix) => {
  expect(difference(ORIGINAL, CHECKED, prefix)).toBeDefined()
})

test.each([
  'Number(previous(), amountField.value)',
  'Number(amountField?.value)',
  'Number(amountField)',
  'Number(amountField.checked)',
  'Number?.(amountField.value)',
  'Number(...amountField.value)',
  'Number(previous() + amountField.value)',
  'custom(amountField.value)',
])('rejects a guard that moves the field read across %s', (expression) => {
  const checked = 'expect(' + expression + ').toBeGreaterThan(0)'
  const original = checked.replace('amountField', 'player.amount()')

  expect(difference(original, checked)).toBeDefined()
})
