import { expect, test } from 'vitest'

import {
  annotationBlockers,
  executableLengthProblems,
} from './deepseek-annotation-screen.mts'

const INPUT = 'tests/quality/legacy.mjs'
const ORIGINAL = 'export const original = 1'
const SOURCE =
  'function count(value: {\n' + 'field: string\n' + 'other: string\n' + '}) {\n'
const STEP = 'value.field.trim()\n'

test('measures executable lines after type removal, including guards', () => {
  const limit = SOURCE + STEP.repeat(77) + '}'
  const guard = "if (!value) { throw new Error('value') }\n"
  const longer = SOURCE + guard + STEP.repeat(77) + '}'

  expect(executableLengthProblems(limit)).toEqual([])
  expect(executableLengthProblems(longer)).toHaveLength(1)
  expect(annotationBlockers(INPUT, 1, [], longer)).toEqual([
    'executable-function-length',
  ])
})

test('keeps the existing lint gate and checks the diagnostic range', () => {
  const lint = [
    INPUT + ' max-lines-per-function: 1 lint problems, 0 allowed',
    INPUT + ' no-nested-ternary: 1 lint problems, 0 allowed',
    'tests/other.mjs id-length: 1 lint problems, 0 allowed',
  ]

  expect(annotationBlockers(INPUT, 20, [], ORIGINAL)).toEqual([])
  expect(annotationBlockers(INPUT, 21, [], ORIGINAL)).toEqual([
    'too-many-diagnostics',
  ])
  expect(annotationBlockers(INPUT, 0, [], ORIGINAL)).toEqual(['local-review'])
  expect(annotationBlockers(INPUT, 1, [], undefined)).toEqual([
    'syntax-or-fidelity',
  ])
  expect(annotationBlockers(INPUT, 1, lint, ORIGINAL)).toEqual([
    'max-lines-per-function',
    'no-nested-ternary',
  ])
  expect(
    annotationBlockers(
      INPUT,
      1,
      ['tests/quality/legacy.mts: no lint result'],
      ORIGINAL,
    ),
  ).toEqual(['missing-lint'])
})

test('holds unawaited promises for local review before requesting types', () => {
  const rule = '@typescript-eslint/no-floating-promises'
  const warning = INPUT + ' ' + rule + ': 10 lint problems, 0 allowed'
  const unrelated = warning.replace(INPUT, 'tests/other.mjs')

  expect(annotationBlockers(INPUT, 1, [warning], ORIGINAL)).toEqual([rule])
  expect(annotationBlockers(INPUT, 1, [unrelated], ORIGINAL)).toEqual([])
})
