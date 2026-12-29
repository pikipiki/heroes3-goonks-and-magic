import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { z } from 'zod'

const REPORT = z.object({
  numTotalTests: z.int().nonnegative(),
  numPassedTests: z.int().nonnegative(),
  numFailedTests: z.int().nonnegative(),
  testResults: z.array(
    z.object({
      name: z.string(),
      assertionResults: z.array(
        z.object({ fullName: z.string(), status: z.string() }),
      ),
    }),
  ),
})

function readReport(filename: string): z.infer<typeof REPORT> {
  const serialized: unknown = JSON.parse(readFileSync(filename, 'utf8'))

  return REPORT.parse(serialized)
}

function canonicalCases(
  report: z.infer<typeof REPORT>,
): Record<string, string[]> {
  const cases: Record<string, string[]> = {}
  for (const suite of report.testResults) {
    const path = suite.name.replace(/\.[cm]?[jt]sx?$/u, '')
    assert(!Object.hasOwn(cases, path), 'Suite appears twice: ' + path)
    const tests = suite.assertionResults.map((test) =>
      JSON.stringify([test.fullName, test.status]),
    )
    cases[path] = tests.sort()
  }

  return cases
}

function countReport(report: z.infer<typeof REPORT>): number[] {
  const { numTotalTests, numPassedTests, numFailedTests } = report

  return [numTotalTests, numPassedTests, numFailedTests]
}

const [, , baseline, candidate] = process.argv
if (!baseline || !candidate) {
  throw new Error(
    'Usage: verify-migrated-vitest.mts BASELINE.json CANDIDATE.json',
  )
}

const before = readReport(baseline)
const after = readReport(candidate)
assert(before.numTotalTests > 0, 'No original test cases')
assert.equal(before.numFailedTests, 0, 'The original tests failed')
assert.deepEqual(countReport(after), countReport(before))
assert.deepEqual(canonicalCases(after), canonicalCases(before))
console.log(
  `${after.numTotalTests} tests identiques, ${after.numPassedTests} réussis.`,
)
