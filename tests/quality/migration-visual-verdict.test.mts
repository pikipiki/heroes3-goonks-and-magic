import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import {
  visualVerdictLayout,
  VISUAL_REPORT,
} from './migration-visual-verdict.mts'

const ORIGINAL = readFileSync(
  new URL('./fixtures/visual-report-4c203ddd.txt', import.meta.url),
  'utf8',
)
const REPORT = visualVerdictLayout(ORIGINAL, VISUAL_REPORT)

test('keeps the original success branch and evaluates a blocked verdict only on failure', () => {
  const unknown = ORIGINAL.replace('running', 'waiting')
  const other = 'tests/quality/visual/other.mts'

  expect(visualVerdictLayout(unknown, VISUAL_REPORT)).toBe(unknown)
  expect(visualVerdictLayout(ORIGINAL, other)).toBe(ORIGINAL)
  expect(REPORT).toContain('? blockingVerdict(count)')
  expect(
    guardedMigrationDifference(ORIGINAL, REPORT, VISUAL_REPORT),
  ).toBeUndefined()
})

test.each([
  ["count('running')", "count('passed')"],
  ["'incomplet'", "'réussi'"],
  ["'échec'", "'incomplet'"],
  ['? blockingVerdict(count)', "? 'réussi'"],
  ["required(lines[index], 'error line')", 'lines[0]'],
  ['undeclared.length + failures.length', 'failures.length'],
  ['.slice(0, 300)', '.slice(0, 20)'],
  ['summary.json', 'other.json'],
])('rejects a changed report expression %s', (original, replacement) => {
  const changed = REPORT.replace(original, replacement)

  expect(changed).not.toBe(REPORT)
  expect(
    guardedMigrationDifference(ORIGINAL, changed, VISUAL_REPORT),
  ).toBeDefined()
})

const PIXEL_TARGET = 'tests/quality/visual-pixel-tolerance.test.mts'
const PIXELS = readFileSync(
  new URL('./fixtures/visual-pixel-9e16de9f.txt', import.meta.url),
  'utf8',
)
const PAINT = visualVerdictLayout(PIXELS, PIXEL_TARGET)

test('converts only the two exact pixel branches into early returns', () => {
  const changed = PIXELS.replace('return image', 'return null')

  expect(visualVerdictLayout(changed, PIXEL_TARGET)).toBe(changed)
  expect(PAINT).toContain('if (column < 3) { return dark }')
  expect(PAINT).toContain('if (column === 2) { return light }')
  expect(
    guardedMigrationDifference(PIXELS, PAINT, PIXEL_TARGET),
  ).toBeUndefined()
})

test.each([
  ['return dark', 'return light'],
  ['row < 2', 'row < 3'],
  ['toleratedClusterSize + 1', 'toleratedClusterSize'],
  ['toBe(16)', 'toBe(0)'],
  ['test(', 'test.skip('],
])('rejects a pixel test change to %s', (original, replacement) => {
  const changed = PAINT.replace(original, replacement)

  expect(changed).not.toBe(PAINT)
  expect(
    guardedMigrationDifference(PIXELS, changed, PIXEL_TARGET),
  ).toBeDefined()
})

const QUEUE_TARGET = 'tests/quality/visual/queue-store.mts'
const QUEUE = readFileSync(
  new URL('./fixtures/visual-queue-4c41e9f5.txt', import.meta.url),
  'utf8',
)
const CHECKED = visualVerdictLayout(QUEUE, QUEUE_TARGET)

test('checks the stored queue and preserves the permission error code', () => {
  const other = QUEUE.replace('EPERM', 'ESRCH')

  expect(visualVerdictLayout(other, QUEUE_TARGET)).toBe(other)
  expect(CHECKED).toContain('storedQueue(JSON.parse(')
  expect(CHECKED).toContain("error.code === 'EPERM'")
  expect(
    guardedMigrationDifference(QUEUE, CHECKED, QUEUE_TARGET),
  ).toBeUndefined()
})

test.each([
  ['EPERM', 'ESRCH'],
  ['queue-schema.mts', 'other.mts'],
  ['process.kill(pid, 0)', 'process.kill(pid + 1, 0)'],
  ['job.attempts = 0', 'job.attempts = 1'],
  ["job.status = 'skipped'", "job.status = 'passed'"],
])('rejects a modified queue operation %s', (original, replacement) => {
  const changed = CHECKED.replace(original, replacement)

  expect(changed).not.toBe(CHECKED)
  expect(guardedMigrationDifference(QUEUE, changed, QUEUE_TARGET)).toBeDefined()
})

const RUNNER_TARGET = 'tests/quality/visual/runner.mts'
const RUNNER = readFileSync(
  new URL('./fixtures/visual-runner-9df90715.txt', import.meta.url),
  'utf8',
)
const SCHEDULED = visualVerdictLayout(RUNNER, RUNNER_TARGET)

test('checks only the recorded runner and reads elapsed milliseconds from the same date', () => {
  const other = RUNNER.replace('Date.now()', '0')

  expect(visualVerdictLayout(other, RUNNER_TARGET)).toBe(other)
  expect(SCHEDULED).toContain('Date.now() - startedAt.valueOf()')
  expect(
    guardedMigrationDifference(RUNNER, SCHEDULED, RUNNER_TARGET),
  ).toBeUndefined()
})

test.each([
  ['startedAt.valueOf()', 'Date.now()'],
  ['maxAttempts = 3', 'maxAttempts = 4'],
  ['job.attempts < maxAttempts', 'true'],
  ['outcome.code === 0', 'true'],
  ['runner-schema.mts', 'other.mts'],
  ['runnerQueue(readQueue(runDir))', 'readQueue(runDir)'],
  ['completedAttempt(entry)', 'entry'],
  ['failureStack(error)', "''"],
  ['changedPixels ?', 'false ?'],
])('rejects an altered run expression %s', (original, replacement) => {
  const changed = SCHEDULED.replace(original, replacement)

  expect(changed).not.toBe(SCHEDULED)
  expect(
    guardedMigrationDifference(RUNNER, changed, RUNNER_TARGET),
  ).toBeDefined()
})

const MAP_TARGET = 'tests/quality/visual/dependency-map.mts'
const ORIGINAL_MAP = readFileSync(
  new URL('./fixtures/visual-map-278f511f.txt', import.meta.url),
  'utf8',
)
const CHECKED_MAP = visualVerdictLayout(ORIGINAL_MAP, MAP_TARGET)

test('only accepts the recorded dependency map and its dictionary checks', () => {
  const other = ORIGINAL_MAP.replace('version: 1', 'version: 2')

  expect(visualVerdictLayout(other, MAP_TARGET)).toBe(other)
  expect(
    guardedMigrationDifference(ORIGINAL_MAP, CHECKED_MAP, MAP_TARGET),
  ).toBeUndefined()
})

test.each([
  ['IMAGE_FIELDS.parse(match)', 'match'],
  ['map.dictionary.files[index]', 'map.dictionary.files[0]'],
  ['map.dictionary.tokens[index]', 'map.dictionary.tokens[0]'],
  ['reasons.length < 6', 'reasons.length < 1'],
  ['result.full = true', 'result.full = false'],
  ['!relocated', 'relocated'],
  ['tooling } = options', 'tooling } = {}'],
])('rejects altered dependency tracking %s', (original, replacement) => {
  const changed = CHECKED_MAP.replace(original, replacement)

  expect(changed).not.toBe(CHECKED_MAP)
  expect(
    guardedMigrationDifference(ORIGINAL_MAP, changed, MAP_TARGET),
  ).toBeDefined()
})

const WORKSPACE_TARGET = 'tests/quality/visual/workspace.mts'
const WORKSPACE = readFileSync(
  new URL('./fixtures/visual-workspace-0d14a9e8.txt', import.meta.url),
  'utf8',
)
const PREPARED = visualVerdictLayout(WORKSPACE, WORKSPACE_TARGET)

test('keeps reference selection and reads the working tree only without a target', () => {
  const other = WORKSPACE.replace('origin/main', 'HEAD')

  expect(visualVerdictLayout(other, WORKSPACE_TARGET)).toBe(other)
  expect(PREPARED).toContain('PACKAGE.parse(require(')
  expect(
    guardedMigrationDifference(WORKSPACE, PREPARED, WORKSPACE_TARGET),
  ).toBeUndefined()
})

test.each([
  ["'success'", "'failed'"],
  ["'origin/main'", "'HEAD'"],
  ["'pages.yml'", "'qualify-lot.yml'"],
  ['workingTreeFile(root, path),', 'null,'],
  ['gitShow(root, target, path)', 'gitShow(root, from, path)'],
  ['--frozen-lockfile', '--no-frozen-lockfile'],
  ['sha256', 'sha512'],
])(
  'rejects altered reference selection or preparation at %s',
  (before, after) => {
    const changed = PREPARED.replace(before, after)

    expect(changed).not.toBe(PREPARED)
    expect(
      guardedMigrationDifference(WORKSPACE, changed, WORKSPACE_TARGET),
    ).toBeDefined()
  },
)

const IMPACT_TARGET = 'tests/quality/visual/ci-impact.mts'
const IMPACT_SOURCE = readFileSync(
  new URL('./fixtures/visual-ci-0224f626.txt', import.meta.url),
  'utf8',
)
const VALIDATED_IMPACT = visualVerdictLayout(IMPACT_SOURCE, IMPACT_TARGET)

test('checks capture dependencies on the original impact analysis only', () => {
  const other = IMPACT_SOURCE.replace('baseline-sha.txt', 'other.txt')

  expect(visualVerdictLayout(other, IMPACT_TARGET)).toBe(other)
  expect(VALIDATED_IMPACT).toContain('DEPENDENCIES.parse(JSON.parse(')
  expect(
    guardedMigrationDifference(IMPACT_SOURCE, VALIDATED_IMPACT, IMPACT_TARGET),
  ).toBeUndefined()
})

test.each([
  ['entry.variants < expected', 'false'],
  ['!fetchCommit(root, baselineSha)', 'false'],
  ["impact === 'full'", 'false'],
  ['comparison.artifact !== artifact', 'false'],
  ['if (impact.full)', 'if (false)'],
  ['!reasons.length', 'true'],
])('rejects altered reference reuse at %s', (before, after) => {
  const changed = VALIDATED_IMPACT.replace(before, after)

  expect(changed).not.toBe(VALIDATED_IMPACT)
  expect(
    guardedMigrationDifference(IMPACT_SOURCE, changed, IMPACT_TARGET),
  ).toBeDefined()
})
