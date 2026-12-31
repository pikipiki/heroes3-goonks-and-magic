import { expect, test } from 'vitest'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'tests/era-dwelling-flat-health.test.mts'
const NODE_ASSERT = "import assert from 'node:assert/strict';"
const GUARD = "import {required} from '../src/browser/required-value.mts';"
const EXPECTED_SUM = '25 + values[rank]'
const ASSERTION = 'assert.equal(25 + current[0].val, ' + EXPECTED_SUM + ')'

function difference(source: string, candidate: string): string | undefined {
  return guardedMigrationDifference(
    source,
    GUARD +
      candidate.replace('values[rank]', "required(values[rank],'health')"),
    TARGET,
  )
}

test('keeps the expected indexed term and its evaluation order', () => {
  const source = NODE_ASSERT + ASSERTION

  expect(difference(source, source)).toBeUndefined()
  expect(
    difference(source, source.replace('25 + values', '26 + values')),
  ).toBeDefined()
  expect(
    difference(source, source.replace('current[0]', 'current[1]')),
  ).toBeDefined()
  expect(
    difference(
      source,
      source.replace('values[rank]', "required(values[other],'health')"),
    ),
  ).toBeDefined()
})

test.each([
  ASSERTION.replace('equal', 'notEqual'),
  ASSERTION.replace('assert.equal', 'expect'),
  ASSERTION.replace(EXPECTED_SUM, '25 - values[rank]'),
  ASSERTION.replace(EXPECTED_SUM, 'getBase() + values[rank]'),
  ASSERTION.replace(EXPECTED_SUM, 'values[rank] + 25'),
  ASSERTION.replace(EXPECTED_SUM, 'values[rank]'),
  ASSERTION.replace(EXPECTED_SUM, '25 + values[rank] + 1'),
  'assert.equal(' + EXPECTED_SUM + ', current[0].val)',
  'assert.throws(()=>{' + ASSERTION + '})',
  'const result=' + ASSERTION,
  'register(' + ASSERTION + ')',
  'function local(assert){' + ASSERTION + '}',
])('rejects a guard in %s', (statement) => {
  const source = NODE_ASSERT + statement

  expect(difference(source, source)).toBeDefined()
})

test('only trusts the original Node strict assertion', () => {
  expect(difference(ASSERTION, ASSERTION)).toBeDefined()
})

test.each(['read()', 'record.values[rank]', 'values[next()]'])(
  'refuses a computed term with extra evaluation in %s',
  (term) => {
    const source = NODE_ASSERT + ASSERTION.replace('values[rank]', term)
    const guarded = source.replace(term, 'required(' + term + ",'health')")

    expect(
      guardedMigrationDifference(source, GUARD + guarded, TARGET),
    ).toBeDefined()
  },
)
