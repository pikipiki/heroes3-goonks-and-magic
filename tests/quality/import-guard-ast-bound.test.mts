import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'vitest'
import { scanImports } from '../../tools/migration-harness/import-guard-ast.mjs'

const compiler: unknown = createRequire(
  resolve(process.cwd(), 'tests/quality/package.json'),
)('typescript')

test('rejects a parser-produced tree that exceeds the AST node budget', () => {
  const source = ';'.repeat(200002)

  assert.throws(
    () => scanImports(compiler, 'src/example.ts', source),
    /AST bound exceeded/,
  )
})
