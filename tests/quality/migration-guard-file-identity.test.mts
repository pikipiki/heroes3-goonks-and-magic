import { expect, test } from 'vitest'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'tests/local-test-assets.test.mts'
const IMPORTS =
  "import fs from 'node:fs'; import assert from 'node:assert/strict';"
const GUARD = "import {required} from '../src/browser/required-value.mts';"
const ORIGINAL = 'assert.equal(fs.statSync(files[index + 5]).ino, other)'
const CHECKED = ORIGINAL.replace(
  'files[index + 5]',
  "required(files[index + 5], 'path')",
)

function difference(source: string, imports = IMPORTS): string | undefined {
  const prior = source.replace(
    "required(files[index + 5], 'path')",
    'files[index + 5]',
  )
  const candidate = imports + GUARD + source

  return guardedMigrationDifference(imports + prior, candidate, TARGET)
}

test('retains the indexed file read on either side of a strict comparison', () => {
  expect(difference(CHECKED)).toBeUndefined()
  expect(
    difference(
      "assert.notEqual(other, fs.statSync(required(files[index + 5], 'path')).ino)",
    ),
  ).toBeUndefined()
})

test.each(['files[0]', 'files[index]', 'files[index + 5]'])(
  'allows only the path check for %s',
  (path) => {
    const original = IMPORTS + ORIGINAL.replace('files[index + 5]', path)
    const candidate =
      IMPORTS + GUARD + CHECKED.replace('files[index + 5]', path)

    expect(
      guardedMigrationDifference(original, candidate, TARGET),
    ).toBeUndefined()
  },
)

test.each([
  ['index + 5', 'index + 6'],
  ['files', 'others'],
  ['equal', 'notEqual'],
  ['other', 'expected'],
])('rejects a change to %s', (part, replacement) => {
  const candidate = IMPORTS + GUARD + CHECKED.replace(part, replacement)

  expect(
    guardedMigrationDifference(IMPORTS + ORIGINAL, candidate, TARGET),
  ).toBeDefined()
})

test.each([
  ['statSync', 'lstatSync'],
  ['.ino', '.size'],
  ['.ino', '?.ino'],
  ['fs.statSync(', 'fs.statSync?.('],
  ['assert.equal(', 'assert.equal?.('],
  ['assert.equal', 'assert.deepEqual'],
  ['other)', 'other, message)'],
  ['.ino', '.ino + 1'],
  ['fs.statSync(', 'fs.statSync(other, '],
])(
  'refuses unmatched file reads with %s replaced by %s',
  (part, replacement) => {
    expect(difference(CHECKED.replace(part, replacement))).toBeDefined()
  },
)

test.each([
  IMPORTS.replace('node:fs', 'other'),
  IMPORTS.replace('node:assert/strict', 'other'),
  IMPORTS + 'function shadow(fs) { return fs }',
  IMPORTS + 'fs.statSync = replacement;',
  IMPORTS + 'assert.equal = replacement;',
])('requires trusted imports with %s', (imports) => {
  expect(difference(CHECKED, imports)).toBeDefined()
})

test.each([
  'files[next()]',
  'files[index++]',
  'files[index + delta]',
  'files?.[index]',
  'files[index - 1]',
  'getFiles()[index]',
])('rejects an unverified path %s', (path) => {
  const original = IMPORTS + ORIGINAL.replace('files[index + 5]', path)
  const candidate = IMPORTS + GUARD + CHECKED.replace('files[index + 5]', path)

  expect(guardedMigrationDifference(original, candidate, TARGET)).toBeDefined()
})

test('rejects a file identity assertion used as a value or inside another assertion', () => {
  expect(difference('const value = ' + CHECKED)).toBeDefined()
  expect(difference('assert.throws(() => { ' + CHECKED + ' })')).toBeDefined()
})

const CSS_TARGET = 'tests/quality/generic-cumulative-303.test.mts'
const CSS_IMPORT = "import { strict as assert } from 'node:assert';"
const CSS_GUARD =
  "import { required } from '../../src/browser/required-value.mts';"
const CSS_READ = "stylesheetImpact('', css, dependents)"
const CSS_ASSERTION = `assert.equal(${CSS_READ}.impacted.size, 2)`
const CHECKED_CSS = CSS_ASSERTION.replace(
  CSS_READ,
  `required(${CSS_READ}, 'stylesheet impact')`,
)

test('confines stylesheet narrowing to the checked comparison and suite', () => {
  const prior = CSS_IMPORT + CSS_ASSERTION
  const proposed = CSS_IMPORT + CSS_GUARD + CHECKED_CSS

  expect(
    guardedMigrationDifference(prior, proposed, CSS_TARGET),
  ).toBeUndefined()
  expect(guardedMigrationDifference(prior, proposed, TARGET)).toBeDefined()

  for (const changed of [
    CHECKED_CSS.replace('size, 2', 'size, 1'),
    CHECKED_CSS.replace('equal', 'notEqual'),
    CHECKED_CSS.replace('css,', 'other,'),
    CHECKED_CSS.replace('2)', "required(2, 'expected'))"),
    '',
  ]) {
    const next = CSS_IMPORT + CSS_GUARD + changed

    expect(guardedMigrationDifference(prior, next, CSS_TARGET)).toBeDefined()
  }

  const suite = `test('impact', () => { ${CSS_ASSERTION} })`
  const skipped = `test.skip('impact', () => { ${CHECKED_CSS} })`

  expect(
    guardedMigrationDifference(
      CSS_IMPORT + suite,
      CSS_IMPORT + CSS_GUARD + skipped,
      CSS_TARGET,
    ),
  ).toBeDefined()
})
