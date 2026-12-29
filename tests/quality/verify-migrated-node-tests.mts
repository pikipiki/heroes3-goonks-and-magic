import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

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

function normalizedResults(filename: string): string[] {
  const serialized = readFileSync(filename, 'utf8').trim()
  assert.notEqual(serialized, '', 'The test report is empty')
  const lines = serialized.split('\n')
  const results: string[] = []
  for (const line of lines) {
    const record: unknown = JSON.parse(line)
    const { path, name, nesting, skip, todo, result } =
      NODE_RESULT.parse(record)
    assert.equal(result, 'test:pass', `Test failed: ${path} ${name}`)
    const suite = path.replace(/\.test\.(?:mjs|mts)$/u, '.test')
    const test = JSON.stringify([suite, name, nesting, skip, todo])
    results.push(test)
  }

  return results.sort()
}

const [, , baseline, candidate] = process.argv
if (!baseline || !candidate) {
  throw new Error(
    'Usage: verify-migrated-node-tests.mts BEFORE.ndjson AFTER.ndjson',
  )
}

const before = normalizedResults(baseline)
const after = normalizedResults(candidate)
assert.deepEqual(after, before)
console.log(`${after.length} résultats de tests Node identiques.`)
