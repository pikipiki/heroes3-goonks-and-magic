import { expect, test } from 'vitest'

import { requireCommand } from '../../work/browser-tests/native-command-payload.mts'
import {
  nativePayloadDraft,
  nativeViewportDraft,
} from './deepseek-native-bridge.mts'
import { improvesState } from './deepseek-native-drafts.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/sample-native-e2e.mts'
const ORIGINAL =
  'const command = (...args) => page.evaluate(values => Module._vcmiMobileCommand(...values), [...args, ...Array(6 - args.length).fill(0)])'
const SPREAD =
  'TS2556: A spread argument must either have a tuple type or be passed to a rest parameter.'

test('checks six fields and forwards the same numeric array', () => {
  const values = [20, 1, 0, 0, 0, 0]

  expect(requireCommand(values)).toBe(values)
  expect(() => requireCommand(null)).toThrow()
  expect(() => requireCommand(values.slice(1))).toThrow()
  expect(() => requireCommand([...values, 0])).toThrow()
  expect(() => requireCommand([20, '1', 0, 0, 0, 0])).toThrow()
})

test('preserves the padded command and rejects unrelated diagnostic changes', () => {
  const draft = nativePayloadDraft(ORIGINAL, TARGET)

  expect(draft).toContain(
    'requireCommand([...args, ...Array<number>(6 - args.length).fill(0)])',
  )
  expect(nativePayloadDraft(draft, TARGET)).toBe(draft)
  expect(guardedMigrationDifference(ORIGINAL, draft, TARGET)).toBeUndefined()
  expect(
    guardedMigrationDifference(ORIGINAL, draft, 'tests/other.mts'),
  ).toBeDefined()
  expect(improvesState([SPREAD], [], 'payload')).toBe(true)
  expect(improvesState([SPREAD], ['TS2339: new'], 'payload')).toBe(false)
  expect(improvesState(['TS2339: other'], [], 'payload')).toBe(false)
})

test.each([
  ['6 - args.length', '5 - args.length'],
  ['fill(0)', 'fill(1)'],
  ['...values', '...other'],
  ['page.evaluate', 'page.evaluateHandle'],
  ['_vcmiMobileCommand', '_otherCommand'],
  ['...args, ...Array', '...other, ...Array'],
])('rejects altered forwarding of %s', (before, after) => {
  const changed = ORIGINAL.replace(before, after)
  const altered = nativePayloadDraft(ORIGINAL, TARGET).replace(before, after)

  expect(nativePayloadDraft(changed, TARGET)).toBe(changed)
  expect(guardedMigrationDifference(changed, altered, TARGET)).toBeDefined()
})

test('refuses calls within an assertion or imports from an unrelated module', () => {
  const draft = nativePayloadDraft(ORIGINAL, TARGET)
  const wrapped =
    ORIGINAL.replace('page.evaluate', 'expect(page.evaluate') +
    ').toBeDefined()'
  const guarded =
    draft.replace('page.evaluate', 'expect(page.evaluate') + ').toBeDefined()'
  const unrelated = draft.replace('native-command-payload', 'other')

  expect(guardedMigrationDifference(ORIGINAL, unrelated, TARGET)).toBeDefined()
  expect(guardedMigrationDifference(wrapped, guarded, TARGET)).toBeDefined()
})

const VIEW = 'const view = goonkMobileState.mapOverview.view;'
const POSITION = 'return {x: view.x + view.w / 2, y: view.y + view.h / 2}'

test.each([
  POSITION,
  'Module._vcmiMobilePointer(view.x + 1, view.y, 1)',
  'return {x:Math.round(view.x+1)}',
])('checks the directly observed viewport for %s', (action) => {
  const source = 'page.evaluate(() => {' + VIEW + action + '})'
  const draft = nativeViewportDraft(source, TARGET)

  expect(draft).toContain('goonkMobileState.mapOverview === null')
  expect(draft).toContain('if (view === undefined)')
  expect(nativeViewportDraft(draft, TARGET)).toBe(draft)
  expect(guardedMigrationDifference(source, draft, TARGET)).toBeUndefined()
  expect(
    guardedMigrationDifference(
      source,
      draft.replace('view.x', 'view.y'),
      TARGET,
    ),
  ).toBeDefined()
})

test.each([
  'return {x: view?.x + 1}',
  'return {x: viewport.x + 1}',
  'if (!view) return; ' + POSITION,
  'log(); ' + POSITION,
])('leaves optional or indirect reads intact for %s', (action) => {
  const source = 'page.evaluate(() => {' + VIEW + action + '})'

  expect(nativeViewportDraft(source, TARGET)).toBe(source)
})
