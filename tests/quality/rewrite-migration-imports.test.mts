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
