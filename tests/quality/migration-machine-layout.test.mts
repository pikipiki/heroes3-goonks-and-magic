import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { namedOrderDraft } from './migration-named-orders.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/wog-machine-participation-cases.mts'
const ORIGINAL = readFileSync(
  new URL('./fixtures/machine-participation-8f40e8a3.txt', import.meta.url),
  'utf8',
)
const DRAFT = namedOrderDraft(ORIGINAL, TARGET)

test('limits machine layout guards to the verified source', () => {
  const changed = ORIGINAL.replace('height >= 48', 'height >= 47')

  expect(DRAFT).toContain('const screens =')
  expect(DRAFT).toContain('context.getImageData')
  expect(DRAFT).toContain('const titleTop =')
  expect(DRAFT).toContain('const indicator =')
  expect(guardedMigrationDifference(ORIGINAL, DRAFT, TARGET)).toBeUndefined()
  expect(namedOrderDraft(changed, TARGET)).not.toContain('const screens =')
})

test.each([
  ['width: 390', 'width: 391'],
  ['height >= 48', 'height >= 47'],
  ['gap >= 10', 'gap >= 9'],
  ['index % 4 === 3', 'index % 4 === 2'],
  ['identity.vitals <= identity.bottom', 'identity.vitals >= identity.bottom'],
  ['grid.clientWidth > 0', 'grid.clientWidth >= 0'],
  ['await setMachine(6, false)', 'await setMachine(6, true)'],
])('rejects a changed measurement or order at %s', (initial, changed) => {
  const mutated = DRAFT.replace(initial, changed)

  expect(mutated).not.toBe(DRAFT)
  expect(guardedMigrationDifference(ORIGINAL, mutated, TARGET)).toBeDefined()
})
