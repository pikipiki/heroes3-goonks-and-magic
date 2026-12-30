import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { relative } from 'node:path'

import { z } from 'zod'

const STATUS_REASON = z.union([z.boolean(), z.string()]).optional()
const NODE_RESULT = z.object({
  path: z.string(),
  name: z.string(),
  nesting: z.int().nonnegative(),
  skip: STATUS_REASON,
  todo: STATUS_REASON,
  result: z.enum(['test:pass', 'test:fail']),
})

const ASSERTION_RESULT = z.object({
  suite: z.string(),
  assertions: z.record(z.string(), z.int().positive()),
})

function normalizedAssertionResults(filename: string): Map<string, string> {
  const serialized = readFileSync(filename, 'utf8').trim()
  assert.notEqual(serialized, '', 'The assertion report is empty')
  const assertions = new Map<string, string>()
  for (const line of serialized.split('\n')) {
    const record: unknown = JSON.parse(line)
    const result = ASSERTION_RESULT.parse(record)
    const suitePath = relative(process.cwd(), result.suite)
    const suite = suitePath.replace(/\.test\.(?:mjs|mts)$/u, '.test')
    assert.equal(
      assertions.has(suite),
      false,
      'Duplicate assertion suite: ' + suite,
    )
    const methodCounts = Object.entries(result.assertions).sort(
      ([first], [second]) => first.localeCompare(second),
    )
    assertions.set(suite, JSON.stringify(methodCounts))
  }

  return assertions
}

function normalizedResults(filename: string): {
  readonly tests: readonly string[]
  readonly suites: ReadonlySet<string>
} {
  const serialized = readFileSync(filename, 'utf8').trim()
  assert.notEqual(serialized, '', 'The test report is empty')
  const lines = serialized.split('\n')
  const results: string[] = []
  const suites = new Set<string>()
  for (const line of lines) {
    const record: unknown = JSON.parse(line)
    const { path, name, nesting, skip, todo, result } =
      NODE_RESULT.parse(record)
    assert.equal(result, 'test:pass', `Test failed: ${path} ${name}`)
    const suite = path.replace(/\.test\.(?:mjs|mts)$/u, '.test')
    const test = JSON.stringify([suite, name, nesting, skip, todo])
    results.push(test)
    suites.add(suite)
  }

  const tests = results.sort()

  return { tests, suites }
}

const [, , baseline, candidate, baselineAssertions, candidateAssertions] =
  process.argv
const missingReports = !baseline || !candidate
const missingCounterpart =
  Boolean(baselineAssertions) !== Boolean(candidateAssertions)
if (missingReports || missingCounterpart) {
  throw new Error(
    'Usage: verify-migrated-node-tests.mts BEFORE.ndjson AFTER.ndjson [BEFORE_ASSERTIONS.ndjson AFTER_ASSERTIONS.ndjson]',
  )
}

const before = normalizedResults(baseline)
const after = normalizedResults(candidate)
assert.deepEqual(after.tests, before.tests)
if (baselineAssertions && candidateAssertions) {
  const beforeCounts = normalizedAssertionResults(baselineAssertions)
  const afterCounts = normalizedAssertionResults(candidateAssertions)
  assert.deepEqual(new Set(beforeCounts.keys()), before.suites)
  assert.deepEqual(afterCounts, beforeCounts)
}

console.log(`${after.tests.length} résultats de tests Node identiques.`)
