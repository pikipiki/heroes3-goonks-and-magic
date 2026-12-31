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

const TARGET = 'tests/quality/menu-launch.test.mts'
const VITEST = "import { expect } from 'vitest';"
const HELPER =
  "import { required } from '../../src/browser/required-value.mts';"
const PENDING = VITEST + ' expect(launch.pending.action).toBe(47)'
const ALIAS = "const currentLaunch = required(launch.pending, 'launch');"
const EXPECTED = 'expect(currentLaunch.action).toBe(47)'
const PROPOSAL = [VITEST, HELPER, ALIAS, EXPECTED].join(' ')

test('checks a single pending launch read before its assertion', () => {
  expect(guardedMigrationDifference(PENDING, PROPOSAL, TARGET)).toBeUndefined()
})

test.each([
  PROPOSAL.replace(ALIAS, ALIAS + ' advance();'),
  PROPOSAL.replace('const currentLaunch', 'export const currentLaunch'),
  PROPOSAL.replace('const currentLaunch', 'let currentLaunch'),
  PROPOSAL.replace('launch.pending', 'launch.other'),
  PROPOSAL.replace(EXPECTED, EXPECTED + '; log(currentLaunch)'),
  PROPOSAL.replace(EXPECTED, ''),
  PROPOSAL.replace('47', '23'),
  PROPOSAL.replace('required-value', 'unchecked-value'),
  PROPOSAL.replace('{ required }', '* as required'),
  PROPOSAL.replace('{ required }', '{ type required }'),
  PROPOSAL.replace('{ required }', '{ unsafe as required }'),
  PROPOSAL.replace('const currentLaunch', 'await using currentLaunch'),
  PROPOSAL.replace('const currentLaunch', 'using currentLaunch'),
  PROPOSAL.replace('const currentLaunch', 'for (const currentLaunch').replace(
    EXPECTED,
    'ready;) ' + EXPECTED,
  ),
])('refuses a different launch or execution order in %s', (candidate) => {
  expect(guardedMigrationDifference(PENDING, candidate, TARGET)).toBeDefined()
})

test('checks a shared guard with the root test import path', () => {
  const rootProposal = PROPOSAL.replace('../../src', '../src')

  expect(
    guardedMigrationDifference(
      PENDING,
      rootProposal,
      'tests/menu-launch.test.mts',
    ),
  ).toBeUndefined()
})

test('keeps an awaited event as the initializer of a guarded binding', () => {
  const original = `async function next() {
    const [step] = await once(steps, 'step')
    return step
  }`
  const proposed = `async function next() {
    const payload: unknown[] = await once(steps, 'step')
    if (payload[0] === undefined) { throw new Error('Empty event') }
    const [step] = payload
    return step
  }`

  expect(guardedMigrationDifference(original, proposed)).toBeUndefined()
  expect(
    guardedMigrationDifference(original, proposed.replace("'step'", "'done'")),
  ).toBeDefined()
})

test('keeps a removed event binding separate from a preceding guard', () => {
  const original =
    'const emitter = new Source(); const [step] = read(emitter); display(step)'
  const proposed = `
    const emitter = new Source()
    if (emitter === undefined) { throw new Error('Missing emitter') }
    const payload = read(emitter)
    if (payload[0] === undefined) { throw new Error('Missing step') }
    const [step] = payload
    display(other)
  `

  expect(guardedMigrationDifference(original, proposed)).toBeDefined()
})

const CONFIG_FILE =
  'tools/migration-harness/native-coverage-fixtures/generic-vitest-config-native.test.mts'
const CONFIG_IMPORT =
  "import config from '../../../tests/quality/vitest.config.mts'"
const NAMES =
  'assert.deepEqual(config.test.projects.map(project => project.test.name), ["node"])'
const PROJECTS = `if (!config.test.projects.every(project =>
  typeof project === 'object' && project !== null &&
  'test' in project && project.test !== undefined)) {
  throw new Error('Missing project settings')
}`

test('keeps the original assertion after checking inline project settings', () => {
  const prior = [CONFIG_IMPORT, NAMES].join('\n')
  const typed = [CONFIG_IMPORT, PROJECTS, NAMES].join('\n')

  expect(guardedMigrationDifference(prior, typed, CONFIG_FILE)).toBeUndefined()
  expect(
    guardedMigrationDifference(prior, typed, 'tests/other.test.mts'),
  ).toBeDefined()
})

test.each([
  PROJECTS.replace('every', 'some'),
  PROJECTS.replace('project.test !== undefined', 'write(project)'),
  PROJECTS.replace(
    'project.test !== undefined',
    'project.test.name === "node"',
  ),
  PROJECTS.replace('throw new Error', 'return new Error'),
  PROJECTS.replace('config.test.projects', 'otherProjects'),
  PROJECTS + ' change();',
])('rejects a changed configuration check in %s', (guard) => {
  const start = 'function check() {'
  const prior = [CONFIG_IMPORT, start, NAMES, '}'].join('\n')
  const candidate = [CONFIG_IMPORT, start, guard, NAMES, '}'].join('\n')

  expect(
    guardedMigrationDifference(prior, candidate, CONFIG_FILE),
  ).toBeDefined()
})

test.each([
  CONFIG_IMPORT.replace('vitest.config', 'other'),
  'const config = loadSettings()',
  CONFIG_IMPORT + '; function shadow(config) {}',
])('requires the real project configuration in %s', (setup) => {
  const prior = [setup, NAMES].join('\n')
  const candidate = [setup, PROJECTS, NAMES].join('\n')

  expect(
    guardedMigrationDifference(prior, candidate, CONFIG_FILE),
  ).toBeDefined()
})

const CACHE_TEST = 'tests/era-source-xp-cache14.test.mts'
const CACHE_LINES =
  "import assert from 'node:assert/strict'; assert.deepEqual(cache.table.slice(0,4).map(row=>row.sourceLine),[1,2,3,4])"
const CHECKED_LINES = CACHE_LINES.replace(
  'row=>row.sourceLine',
  "row=>{if(row===null){throw new Error('Empty slot')}return row.sourceLine}",
)

test('keeps strict equality when reading a nullable cache record', () => {
  expect(
    guardedMigrationDifference(CACHE_LINES, CHECKED_LINES, CACHE_TEST),
  ).toBeUndefined()
})

test.each([
  CHECKED_LINES.replace('row===null', 'other===null'),
  CHECKED_LINES.replace('row===null', 'row!==null'),
  CHECKED_LINES.replace('throw new Error', 'return new Error'),
  CHECKED_LINES.replace('row.sourceLine', 'row.otherLine'),
  CHECKED_LINES.replace('[1,2,3,4]', '[1,2,3,5]'),
  CHECKED_LINES.replace('deepEqual', 'notDeepEqual'),
  CHECKED_LINES.replace('row===null', 'modify()===null'),
])('rejects altered cache evidence in %s', (candidate) => {
  expect(
    guardedMigrationDifference(CACHE_LINES, candidate, CACHE_TEST),
  ).toBeDefined()
})

test.each([
  ['row=>', '(row, index)=>'],
  ['row=>', '({row})=>'],
  ['row.sourceLine', 'row'],
  ['row.sourceLine', 'other.sourceLine'],
  ['.map(', '.filter('],
  ['assert.deepEqual(', 'assert.deepEqual([],'],
  ['assert.deepEqual(', 'assert.notDeepEqual('],
  ['node:assert/strict', 'other'],
])('rejects a guard in an unsupported context %s → %s', (oldText, newText) => {
  const prior = CACHE_LINES.replace(oldText, newText)
  const proposed = CHECKED_LINES.replace(oldText, newText)

  expect(guardedMigrationDifference(prior, proposed, CACHE_TEST)).toBeDefined()
})

test.each([
  ['if(row', 'change();if(row'],
  ['return row', 'change();return row'],
  ['return row', 'use();row'],
  ['return row.sourceLine', 'show(row.sourceLine)'],
])('rejects extra effects near a record guard %s → %s', (oldText, newText) => {
  const proposed = CHECKED_LINES.replace(oldText, newText)

  expect(
    guardedMigrationDifference(CACHE_LINES, proposed, CACHE_TEST),
  ).toBeDefined()
})

function wrapped(script: string): string {
  return (
    script.replace('assert.deepEqual', 'assert.throws(()=>{assert.deepEqual') +
    '})'
  )
}

test('never lets a record guard satisfy an enclosing exception assertion', () => {
  const prior = wrapped(CACHE_LINES)
  const proposed = wrapped(CHECKED_LINES)

  expect(guardedMigrationDifference(prior, proposed, CACHE_TEST)).toBeDefined()
})
