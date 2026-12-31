import { expect, it } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { requireFixture } from './node-fixture.mts'

const TARGET = 'tests/quality/command-line.test.mts'
const IMPORT = "import { requireFixture } from './node-fixture.mts'; "
const READ = 'process.argv'
const CHECKED = "requireFixture(process.argv, 'nodeArguments')"
const ORIGINAL =
  'const originalArgv = process.argv; process.argv = originalArgv'

it('checks the executable and preserves the exact argument array', () => {
  const values = ['node', 'example.mts']

  expect(requireFixture(values, 'nodeArguments')).toBe(values)
  expect(() => requireFixture([], 'nodeArguments')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture(['node', 4], 'nodeArguments')).toThrow(
    'Invalid test fixture',
  )
})

it('allows a guard at the original Node argument read only', () => {
  const candidate = IMPORT + ORIGINAL.replace(READ, CHECKED)

  expect(
    guardedMigrationDifference(ORIGINAL, candidate, TARGET),
  ).toBeUndefined()
})

it.each([
  'const process = other; const originalArgv = process.argv',
  'const originalArgv = process?.argv',
  'const originalArgv = process.env',
  'const originalArgv = fake.argv',
  'let originalArgv = process.argv',
  'function read(process) { const originalArgv = process.argv }',
  'function read() { const originalArgv = process.argv }',
  'expect(process.argv).toBeDefined()',
])('rejects unchecked argument sources in %s', (source) => {
  const candidate =
    IMPORT +
    source.replace(
      /(?:process\??|fake)\.(?:argv|env)/u,
      "requireFixture($&, 'nodeArguments')",
    )

  expect(guardedMigrationDifference(source, candidate, TARGET)).toBeDefined()
})
