import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { rewriteMigrationImports } from './rewrite-migration-imports.mts'

test('updates static, re-exported and dynamic relative imports with the same executable tree', () => {
  const source = `import { original } from './fixture.mjs'
export { original } from "./fixture.mjs"
await import('./fixture.mjs')
export const label = './fixture.mjs'
await import('fixture.mjs')`
  const suite = resolve('tests/example.test.mts')
  const moves = new Map([
    [resolve('tests/fixture.mjs'), resolve('tests/fixture.mts')],
  ])

  const { text, approvals } = rewriteMigrationImports(suite, source, moves)

  expect(text).toContain("import { original } from './fixture.mts'")
  expect(text).toContain('export { original } from "./fixture.mts"')
  expect(text).toContain("await import('./fixture.mts')")
  expect(text).toContain("export const label = './fixture.mjs'")
  expect(text).toContain("await import('fixture.mjs')")
  expect(sameErasedModule(source, text, approvals)).toBe(true)
})

test('updates a top-level Vitest mock without rewriting unrelated mock calls', () => {
  const source = `import { vi as runner } from 'vitest'
runner.mock('./fixture.mjs', () => ({}))
another.mock('./fixture.mjs')
function check(runner) { runner.mock('./fixture.mjs') }`
  const suite = resolve('tests/example.test.mts')
  const moves = new Map([
    [resolve('tests/fixture.mjs'), resolve('tests/fixture.mts')],
  ])

  const { text, approvals } = rewriteMigrationImports(suite, source, moves)

  expect(text).toContain("runner.mock('./fixture.mts',")
  expect(text).toContain("another.mock('./fixture.mjs')")
  expect(text).toContain(
    "function check(runner) { runner.mock('./fixture.mjs') }",
  )
  expect(sameErasedModule(source, text, approvals)).toBe(true)
})

test('updates deferred Vitest mocks and leaves locally shadowed receivers alone', () => {
  const source = `import { vi as runner } from 'vitest'
async function loadFixture() {
  runner.doMock('./fixture.mjs', () => import('./nested.mjs'))
  return import('./fixture.mjs')
}
runner.doUnmock('./fixture.mjs')
function shadowed(runner) { runner.doMock('./fixture.mjs') }
try {} catch (runner) { runner.doUnmock('./fixture.mjs') }
other.doMock('./fixture.mjs')`
  const suite = resolve('tests/example.test.mts')
  const moves = new Map([
    [resolve('tests/fixture.mjs'), resolve('tests/fixture.mts')],
    [resolve('tests/nested.mjs'), resolve('tests/nested.mts')],
  ])

  const { text, approvals } = rewriteMigrationImports(suite, source, moves)

  expect(text).toContain(
    "runner.doMock('./fixture.mts', () => import('./nested.mts'))",
  )
  expect(text).toContain("return import('./fixture.mts')")
  expect(text).toContain("\nrunner.doUnmock('./fixture.mts')")
  expect(text).toContain(
    "function shadowed(runner) { runner.doMock('./fixture.mjs') }",
  )
  expect(text).toContain("catch (runner) { runner.doUnmock('./fixture.mjs') }")
  expect(text).toContain("other.doMock('./fixture.mjs')")
  expect(sameErasedModule(source, text, approvals)).toBe(true)
})

test('moves a local CLI path resolved through the imported Node URL converter', () => {
  const source = `import { fileURLToPath as localPath } from 'node:url'
const script = localPath(new URL('./fixture.mjs', import.meta.url))
const label = new URL('./fixture.mjs', import.meta.url)
function check(URL) { return localPath(new URL('./fixture.mjs', import.meta.url)) }
function convert(localPath) { return localPath(new URL('./fixture.mjs', import.meta.url)) }`
  const suite = resolve('tests/example.test.mts')
  const moves = new Map([
    [resolve('tests/fixture.mjs'), resolve('tests/fixture.mts')],
  ])

  const { text } = rewriteMigrationImports(suite, source, moves)

  expect(text).toContain(
    "const script = localPath(new URL('./fixture.mts', import.meta.url))",
  )
  expect(text).toContain(
    "const label = new URL('./fixture.mjs', import.meta.url)",
  )
  expect(text).toContain(
    "function check(URL) { return localPath(new URL('./fixture.mjs', import.meta.url)) }",
  )
  expect(text).toContain(
    "function convert(localPath) { return localPath(new URL('./fixture.mjs', import.meta.url)) }",
  )
})

const COMMAND_SUITE = resolve('tests/era-bridge-cli.test.mts')
const CURRENT_COMMAND = 'scripts/era-bridge/cli.mjs'
const NEXT_COMMAND = 'scripts/era-bridge/cli.mts'
const SCRIPT_MOVES = new Map([
  [resolve(CURRENT_COMMAND), resolve(NEXT_COMMAND)],
])
const LAUNCH =
  "import {spawnSync as run} from 'node:child_process';run(process.execPath,['scripts/era-bridge/cli.mjs','regeneration'])"

test('follows the executable script and keeps the remaining arguments', () => {
  const { text } = rewriteMigrationImports(COMMAND_SUITE, LAUNCH, SCRIPT_MOVES)

  expect(text).toBe(LAUNCH.replace(CURRENT_COMMAND, NEXT_COMMAND))
})

test.each([
  ['node:child_process', './local.mjs'],
  ['spawnSync', 'execFileSync'],
  ['process.execPath', 'other.execPath'],
  ['process.execPath', 'binary'],
  ['run(process', 'other.run(process'],
  [';run(', ';const process = local;run('],
  [';run(', ';const call = (run) => run('],
  [';run(', ';const args = Array.of('],
  ['process.execPath,[', "process.execPath,['--flag',"],
  ['process.execPath,[', 'process.execPath,options,['],
  [CURRENT_COMMAND, 'scripts/../scripts/era-bridge/cli.mjs'],
])('keeps an untrusted or indirect invocation %s to %s', (before, after) => {
  const source = LAUNCH.replace(before, after)
  const { text } = rewriteMigrationImports(COMMAND_SUITE, source, SCRIPT_MOVES)

  expect(text).toBe(source)
})

test.each([
  "import app from 'scripts/era-bridge/cli.mjs'",
  "const script = ['scripts/era-bridge/cli.mjs']",
])('ignores a non executable path in %s', (source) => {
  const { text } = rewriteMigrationImports(COMMAND_SUITE, source, SCRIPT_MOVES)

  expect(text).toBe(source)
})

test('requires a verified move and a top-level Node suite', () => {
  const otherSuite = resolve('tests/quality/example.test.mts')
  const unrelated = new Map([
    [resolve(CURRENT_COMMAND), resolve('scripts/other.mts')],
  ])

  expect(rewriteMigrationImports(COMMAND_SUITE, LAUNCH, unrelated).text).toBe(
    LAUNCH,
  )
  expect(rewriteMigrationImports(otherSuite, LAUNCH, SCRIPT_MOVES).text).toBe(
    LAUNCH,
  )
})

test('keeps relative paths in arrays when migrating a Node command', () => {
  const prior = "const names = ['./fixture.mjs']"
  const fixture = new Map([
    [resolve('tests/fixture.mjs'), resolve('tests/fixture.mts')],
  ])
  const original = resolve('tests/era-bridge-cli.test.mjs')

  expect(rewriteMigrationImports(original, prior, fixture).text).toBe(prior)
  expect(
    rewriteMigrationImports(original, LAUNCH, SCRIPT_MOVES).text,
  ).toContain(NEXT_COMMAND)
})

test.each([
  "import {vi} from './runner.mjs'; vi.mock('./unit.mjs')",
  "import runner from 'vitest'; runner.mock('./unit.mjs')",
  "import {test} from 'vitest'; test.mock('./unit.mjs')",
  "import {fileURLToPath} from 'node:url'; fileURLToPath(new URL('./unit.mjs', base))",
  "import {fileURLToPath} from 'node:url'; fileURLToPath(new URL('./unit.mjs', module.url))",
  "import {fileURLToPath} from 'node:url'; fileURLToPath(new URL)",
  "import {fileURLToPath} from 'node:url'; fileURLToPath(new URL('./unit.mjs', import.meta.path))",
  "import type {spawnSync} from 'node:child_process'; spawnSync(process.execPath,['scripts/era-bridge/cli.mjs'])",
  "import {type spawnSync} from 'node:child_process'; spawnSync(process.execPath,['scripts/era-bridge/cli.mjs'])",
  "spawnSync(process.execPath,['scripts/era-bridge/cli.mjs'])",
])('leaves unrelated and incomplete bindings unchanged in %s', (source) => {
  const moves = new Map(SCRIPT_MOVES)

  moves.set(resolve('tests/unit.mjs'), resolve('tests/unit.mts'))

  expect(rewriteMigrationImports(COMMAND_SUITE, source, moves).text).toBe(
    source,
  )
})

test('keeps parent imports relative and rejects a quote in the new name', () => {
  const source = "import '../tools/run.mjs'"
  const prior = resolve('tools/run.mjs')
  const next = resolve('tools/run.mts')
  const moves = new Map([[prior, next]])
  const invalid = new Map([[prior, resolve("tools/runner's.mts")]])

  expect(rewriteMigrationImports(COMMAND_SUITE, source, moves).text).toBe(
    "import '../tools/run.mts'",
  )
  expect(() => rewriteMigrationImports(COMMAND_SUITE, source, invalid)).toThrow(
    /Unsupported characters/u,
  )
})

test('does not resolve a deferred mock from an extensionless source', () => {
  const unknownFile = resolve('tests/unknown')
  const source = "import {vi} from 'vitest'; vi.doMock('./fixture.mjs')"
  const moves = new Map([
    [resolve('tests/fixture.mjs'), resolve('tests/fixture.mts')],
  ])

  expect(rewriteMigrationImports(unknownFile, source, moves).text).toBe(source)
})
