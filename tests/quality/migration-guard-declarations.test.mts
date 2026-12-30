import { expect, test, vi } from 'vitest'

import * as blocks from './migration-guard-blocks.mts'
import * as requiredGuards from './migration-required-guard.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const BEFORE =
  'const entry = read(), value = entry.value; assert.equal(value, 1)'
const GUARD = "if (entry === null) { throw new Error('Empty') }"
const VALIDATE = "if (!('value' in entry)) { throw new Error('Missing') }"
const SPLIT = `const entry = read(); ${GUARD} ${VALIDATE} const value = entry.value; assert.equal(value, 1)`

test.each(['', 'function verify()'])(
  'retains the initialization order in %s',
  (wrapper) => {
    const original = wrapper ? wrapper + '{' + BEFORE + '}' : BEFORE
    const proposed = wrapper ? wrapper + '{' + SPLIT + '}' : SPLIT

    expect(guardedMigrationDifference(original, proposed)).toBeUndefined()
  },
)

test.each([
  SPLIT.replace('const value', 'let value'),
  SPLIT.replace('const value', 'export const value'),
  SPLIT.replace('entry.value', 'entry.other'),
  SPLIT.replace('value, 1', 'value, 2'),
  SPLIT.replace(GUARD, 'touch();'),
  SPLIT.replace(VALIDATE, 'touch();'),
  SPLIT.replace('read()', 'other()'),
  SPLIT.replace('assert.equal(value, 1)', ''),
  GUARD + ' ' + BEFORE.replace('1)', '2)'),
  'const entry = read(); ' + GUARD,
  'if (ready) ' + GUARD + ';',
])('rejects a modified declaration or assertion in %s', (proposed) => {
  expect(guardedMigrationDifference(BEFORE, proposed)).toBeDefined()
})

test('keeps already identical declarations and restores guarded object expressions', () => {
  const expression = 'const read = entry => ({ value: entry.value })'
  const guarded = `const read = entry => { ${GUARD} ${VALIDATE} return { value: entry.value } }`

  expect(guardedMigrationDifference(BEFORE, BEFORE)).toBeUndefined()
  expect(guardedMigrationDifference(expression, guarded)).toBeUndefined()
})

test.each([
  "if (null === entry) { throw new Error('Empty') }",
  'if (entry === null) { throw new Error }',
  'if (entry === null) { throw reason }',
])('retains the original return when evaluating %s', (guard) => {
  const proposed = `const read = entry => { ${guard} return }`

  expect(
    guardedMigrationDifference('const read = entry => entry.value', proposed),
  ).toBeDefined()
})

test('rejects overlapping edits at each stage of the guard proof', () => {
  const edit = { start: 0, end: 1, text: '' }
  const overlapping = [edit, edit]

  try {
    vi.spyOn(
      requiredGuards,
      'additionalRequiredGuardEdits',
    ).mockReturnValueOnce(overlapping)

    expect(guardedMigrationDifference(BEFORE, SPLIT)).toBeDefined()

    vi.spyOn(blocks, 'unwrappedBranchEdits').mockReturnValueOnce(overlapping)

    expect(
      guardedMigrationDifference(
        BEFORE,
        SPLIT.replace('entry.value', 'entry.other'),
      ),
    ).toBeDefined()

    const nested = `const read = entry => { ${GUARD} return value => { ${VALIDATE} return value } }`

    expect(
      guardedMigrationDifference(
        'const read = entry => value => value',
        nested,
      ),
    ).toBeDefined()
  } finally {
    vi.restoreAllMocks()
  }
})

const LOOP = 'for (let index = 0; index < count; index++)'
const ASSERTION = 'assert.equal(entry.value, 1)'
const READ = 'const entry: unknown = rows[index]'
const IMPORT = "import assert from 'node:assert/strict'"
const ORIGINAL = `${IMPORT}; ${LOOP} assert.equal(rows[index].value, 1)`
const CHECKED = `${IMPORT}; ${LOOP} { ${READ}; ${GUARD} ${VALIDATE} ${ASSERTION} }`

test('retains the single indexed read and all iterations when validating an unknown entry', () => {
  expect(guardedMigrationDifference(ORIGINAL, CHECKED)).toBeUndefined()
})

test.each([
  CHECKED.replace('rows[index]', 'rows[index++]'),
  CHECKED.replace('index < count', 'index < count - 1'),
  CHECKED.replace(VALIDATE, VALIDATE.replace('entry', 'other')),
  CHECKED.replace(VALIDATE, 'touch(); ' + VALIDATE),
  CHECKED.replace(ASSERTION, 'const duplicate = entry; ' + ASSERTION),
  CHECKED.replace(ASSERTION, 'const duplicate = rows[index]; ' + ASSERTION),
  CHECKED.replace(ASSERTION, ''),
])('rejects altered loop work in %s', (candidate) => {
  expect(guardedMigrationDifference(ORIGINAL, candidate)).toBeDefined()
})
