import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import {
  INSPECTION,
  inspectionOriginal,
  PLANNER,
} from './migration-visual-planning.mts'
import { visualVerdictLayout } from './migration-visual-verdict.mts'

const INSPECT = readFileSync(
  new URL('./fixtures/inspect-503a839b.txt', import.meta.url),
  'utf8',
)
const PLAN = readFileSync(
  new URL('./fixtures/planner-6600dca0.txt', import.meta.url),
  'utf8',
)
const PREVIOUS = INSPECT.replace(
  "import { readImpactReport } from './queue-schema.mts'\n",
  '',
)
  .replace('queuePath, readQueue', 'readQueue')
  .replace('readImpactReport(queuePath(runDir))', 'readQueue(runDir)')
const CHECKED_PLAN = visualVerdictLayout(PLAN, PLANNER)
const CHECKED_INSPECTION = visualVerdictLayout(INSPECT, INSPECTION)

test('matches both registered queue readers and refuses unregistered inputs', () => {
  const other = INSPECT.replace('failed', 'passed')
  const unknown = PLAN.replace('candidate', 'reference')

  expect(visualVerdictLayout(other, INSPECTION)).toBe(other)
  expect(visualVerdictLayout(unknown, PLANNER)).toBe(unknown)
  expect(CHECKED_PLAN).not.toBe(PLAN)
  expect(CHECKED_INSPECTION).not.toBe(INSPECT)
  expect(
    guardedMigrationDifference(PREVIOUS, CHECKED_INSPECTION, INSPECTION),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(INSPECT, CHECKED_INSPECTION, INSPECTION),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(PLAN, CHECKED_PLAN, PLANNER),
  ).toBeUndefined()
})

test.each([
  ["job.status === 'failed'", "job.status === 'passed'"],
  ["status !== 'identique'", 'false'],
  ['jobs.slice(0, 20)', 'jobs.slice(0, 2)'],
  ['readDependencies(mapFile)', '{}'],
])('rejects a change in the inspection report at %s', (before, after) => {
  const changed = CHECKED_INSPECTION.replace(before, after)

  expect(changed).not.toBe(CHECKED_INSPECTION)
  expect(guardedMigrationDifference(INSPECT, changed, INSPECTION)).toBeDefined()
})

test.each([
  ['entry.variants <', 'entry.variants <='],
  ['images.every', 'images.some'],
  ['map.screens.delete(key)', 'void key'],
  ["source: 'candidate'", "source: 'reference'"],
  ['15 * 60 * 1000', '2 * 60 * 1000'],
])('rejects a change in coverage or scheduling at %s', (before, after) => {
  const changed = CHECKED_PLAN.replace(before, after)

  expect(changed).not.toBe(CHECKED_PLAN)
  expect(guardedMigrationDifference(PLAN, changed, PLANNER)).toBeDefined()
})

test('reconstructs the intermediate inspection only from its exact predecessor', () => {
  const rewritten = PREVIOUS.replace('./planner.mjs', './planner.mts')
  const altered = rewritten.replace('failed', 'passed')

  expect(inspectionOriginal(INSPECTION, rewritten)).toBe(INSPECT)
  expect(inspectionOriginal(INSPECTION, altered)).toBe(altered)
  expect(inspectionOriginal(PLANNER, rewritten)).toBe(rewritten)
})
