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
