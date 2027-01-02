import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  readBrowser,
  readProof,
  readReport,
  readScripts,
} from './native-fixtures/storybook-evidence.mts'
import { testSections, STORY_REPLAY } from './migration-test-sections.mts'
import { intactFixtureHelper } from './migration-journey-layout.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const ORIGINAL = readFileSync(
  new URL('./fixtures/storybook-72c8fd45.txt', import.meta.url),
  'utf8',
)
const READERS = readFileSync(
  new URL('./native-fixtures/storybook-evidence.mts', import.meta.url),
  'utf8',
)
const REPLAY = testSections(ORIGINAL, STORY_REPLAY, '')
const POINT = { line: 1, column: null }
const RANGE = { start: POINT, end: POINT }
const BRANCH = {
  type: 'if',
  loc: RANGE,
  locations: [RANGE, { start: {}, end: {} }],
  line: 1,
}
const RECORD = {
  path: 'example',
  statementMap: { 0: RANGE },
  fnMap: { 0: { name: 'example', decl: RANGE, loc: RANGE, line: 1 } },
  branchMap: { 0: BRANCH },
  s: { 0: 1 },
  f: { 0: 1 },
  b: { 0: [1, 0] },
  meta: { version: 1 },
}
const FUNCTION = {
  functionName: 'capture',
  isBlockCoverage: true,
  ranges: [{ startOffset: 0, endOffset: 1, count: 1 }],
}
const SCRIPT = { scriptId: '0', url: '', functions: [FUNCTION] }

test('reads V8 and Chromium ranges without dropping the coverage metadata', () => {
  const proof = {
    run: '1',
    revision: 'revision',
    source_sha256: 'source',
    raw_sha256: 'raw',
  }
  const browser = { ...SCRIPT, source: 'callback' }
  const report = JSON.stringify({ example: RECORD })
  const evidence = readReport(report)

  expect(readProof(JSON.stringify(proof))).toEqual(proof)
  expect(readScripts(Buffer.from(JSON.stringify([SCRIPT])))).toEqual([SCRIPT])
  expect(readBrowser(Buffer.from(JSON.stringify([browser])))).toEqual([browser])
  expect(JSON.stringify(evidence)).toBe(report)
  expect(readReport(Buffer.from(report))).toEqual(evidence)
})

test('rejects missing evidence and negative counters', () => {
  const invalid = JSON.stringify({ example: { ...RECORD, s: { 0: -1 } } })
  const noRanges = { ...SCRIPT, functions: [{ ...FUNCTION, ranges: [] }] }
  const scripts = Buffer.from(JSON.stringify([noRanges]))
  const browser = Buffer.from(JSON.stringify([SCRIPT]))

  expect(() => readReport(invalid)).toThrow(TypeError)
  expect(() => readScripts(scripts)).toThrow()
  expect(() => readBrowser(browser)).toThrow()
  expect(() => readProof('{}')).toThrow()
})

test('binds the Storybook replay to its unchanged input and checked readers', () => {
  const changed = ORIGINAL.replace('50883689693', '50883689694')

  expect(testSections(changed, STORY_REPLAY, '')).toBe(changed)
  expect(intactFixtureHelper(STORY_REPLAY, READERS)).toBe(true)
  expect(intactFixtureHelper(STORY_REPLAY, READERS + ' ')).toBe(false)
  expect(
    guardedMigrationDifference(ORIGINAL, REPLAY, STORY_REPLAY),
  ).toBeUndefined()
  expect(REPLAY.match(/assert\./gu)).toEqual(ORIGINAL.match(/assert\./gu))
})

test.each([
  ['browserInputs.length, 8', 'browserInputs.length, 7'],
  ['assert.deepEqual(combined.b, nativeOnly.b)', ''],
  ['Number.isSafeInteger(count)', 'Boolean(count)'],
  ['gate_closed: false', 'gate_closed: true'],
  ['readScripts(nativeRanges)', '[]'],
  ['total === covered', 'total >= covered'],
])('rejects a changed replay at %s', (before, after) => {
  const changed = REPLAY.replace(before, after)

  expect(changed).not.toBe(REPLAY)
  expect(
    guardedMigrationDifference(ORIGINAL, changed, STORY_REPLAY),
  ).toBeDefined()
})
