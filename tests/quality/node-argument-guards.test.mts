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

const ENGINE_TEST = 'tests/quality/engine-startup.test.mts'
const VM_IMPORT = "import { runInNewContext } from 'node:vm'; "
const LOAD = 'runInNewContext(`${source}fetchRemotePackage`, namespace)'
const GUARDED_LOAD = 'requireFixture(' + LOAD + ", 'packageLoader')"
const ORIGINAL_LOAD = VM_IMPORT + 'const loadPackage = ' + LOAD
const SAFE_LOAD = IMPORT + ORIGINAL_LOAD.replace(LOAD, GUARDED_LOAD)

it('keeps the original package loader and refuses non-callable values', () => {
  const loader: (name: string, size: number) => number = (name, size) =>
    name.length + size

  expect(requireFixture(loader, 'packageLoader')).toBe(loader)
  expect(() => requireFixture(null, 'packageLoader')).toThrow(
    'Invalid test fixture',
  )
  expect(
    guardedMigrationDifference(ORIGINAL_LOAD, SAFE_LOAD, ENGINE_TEST),
  ).toBeUndefined()
})

it.each([
  ['node:vm', 'other'],
  ['fetchRemotePackage', 'fetchOther'],
  ['namespace', 'other'],
  ['source', 'another'],
  ['runInNewContext(', 'other('],
  ['namespace)', 'namespace, options)'],
])('rejects a loader guard after changing %s', (before, after) => {
  const previous = ORIGINAL_LOAD.replace(before, after)
  const proposed = SAFE_LOAD.replace(before, after)

  expect(
    guardedMigrationDifference(previous, proposed, ENGINE_TEST),
  ).toBeDefined()
})

it.each([
  'consume(process.argv)',
  'const [executable] = process.argv',
  'const args = process.argv, executable = args[0]',
])('keeps the original argument binding in %s', (source) => {
  const proposed = IMPORT + source.replace(READ, CHECKED)

  expect(guardedMigrationDifference(source, proposed, TARGET)).toBeDefined()
})

it('rejects a loader value without a VM call', () => {
  const prior = ORIGINAL_LOAD.replace(LOAD, 'namespace')
  const proposed = SAFE_LOAD.replace(LOAD, 'namespace')

  expect(guardedMigrationDifference(prior, proposed, ENGINE_TEST)).toBeDefined()
})

const IDENTITY_MODULE =
  "'../scripts/era-bridge/gameplay/advanced-class-identity.mjs'"
const COMPILER = 'compileAdvancedClassIdentity'
const BINDING = '{' + COMPILER + '}'
const DYNAMIC = 'await import(' + IDENTITY_MODULE + ')'
const IMPORTED = 'const ' + BINDING + '=' + DYNAMIC + ';'
const PROGRAM = 'const program = ' + COMPILER + '(bytes)'
const GUARDED = 'requireFixture(' + COMPILER + "(bytes), 'identityProgram')"

it.each([
  IMPORTED.replace(BINDING, '{...' + COMPILER + '}') + PROGRAM,
  IMPORTED.replace(BINDING, '[' + COMPILER + ']') + PROGRAM,
  'const {wrapper:' + BINDING + '}=' + DYNAMIC + ';' + PROGRAM,
  IMPORTED.replace(DYNAMIC, 'substitute') + PROGRAM,
  IMPORTED.replace(DYNAMIC, 'await replacement') + PROGRAM,
  IMPORTED.replace(IDENTITY_MODULE, 'path') + PROGRAM,
  IMPORTED + PROGRAM.replace(COMPILER, 'replacement'),
  PROGRAM + ';' + IMPORTED,
])('refuses an unverified compiler or call order in %s', (body) => {
  const prior = 'async function run(){' + body + '}'
  const replacement = body.includes('replacement(bytes)')
    ? 'replacement'
    : COMPILER
  const checked = GUARDED.replace(COMPILER, replacement)
  const proposed = IMPORT + prior.replace(replacement + '(bytes)', checked)

  expect(guardedMigrationDifference(prior, proposed, TARGET)).toBeDefined()
})
