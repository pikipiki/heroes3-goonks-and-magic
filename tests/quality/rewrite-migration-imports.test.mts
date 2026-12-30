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
