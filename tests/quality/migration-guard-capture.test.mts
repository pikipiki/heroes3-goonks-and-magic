import { expect, test } from 'vitest'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'tests/quality/cpp-quality-checks.test.mts'
const VITEST = "import {expect} from 'vitest';"
const GUARD = "import {required} from '../../src/browser/required-value.mts';"
const MATCH = 'call[0].match(/(\\d+) standalone/)'
const READ = 'required(' + MATCH + ", 'standalone count')"
const ORIGINAL =
  'expect(clean.log.mock.calls.map((call) => ' +
  MATCH +
  "[1])).toEqual(['0','1'])"
const CHECKED = ORIGINAL.replace(MATCH, READ)

function difference(
  original: string,
  proposal: string,
  imports = VITEST,
): string | undefined {
  return guardedMigrationDifference(
    imports + original,
    imports + GUARD + proposal,
    TARGET,
  )
}

test('retains the match, selected capture, call order and expected values', () => {
  expect(difference(ORIGINAL, CHECKED)).toBeUndefined()
})

test.each([
  ['[1]', '[0]'],
  ['[0]', '[1]'],
  ['standalone', 'other'],
  ["'0'", "'2'"],
  ['.toEqual', '.toContain'],
  ['clean.log', 'other.log'],
])('rejects a changed %s in the captured report', (part, replacement) => {
  expect(difference(ORIGINAL, CHECKED.replace(part, replacement))).toBeDefined()
})

test.each([
  ['.match(', '?.match('],
  ['.match(', '.match?.('],
  ['.match(', '.search('],
  ['[0]', '[read()]'],
  ['[1]', '?.[1]'],
  ['[1]', '[capture]'],
  ['.calls.map(', '.calls.flatMap('],
  ['.calls.map(', '.calls?.map('],
  ['clean.log.mock.calls', 'records'],
  ['(call) =>', 'async (call) =>'],
  ['(call) =>', '(call = next()) =>'],
  ['expect(', 'expect(() => '],
  ['.toEqual(', '.toThrow('],
  ['.toEqual(', '.not.toEqual('],
  ["['0','1']", 'values'],
  ['/(\\d+) standalone/', 'pattern'],
])(
  'rejects a guard in an unsupported %s expression with %s',
  (part, replacement) => {
    const prior = ORIGINAL.replace(part, replacement)
    const next = CHECKED.replace(part, replacement)

    expect(difference(prior, next)).toBeDefined()
  },
)

test('rejects an untrusted matcher and a nested assertion', () => {
  expect(
    difference(ORIGINAL, CHECKED, VITEST.replace('vitest', 'other')),
  ).toBeDefined()
  expect(
    difference('expect(' + ORIGINAL + ')', 'expect(' + CHECKED + ')'),
  ).toBeDefined()
})
