import { readFileSync } from 'node:fs'
import compiler from 'typescript'
import { expect, test, vi } from 'vitest'

import { scanImports } from '../../tools/migration-harness/import-guard-ast.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { importScannerLayout } from './migration-import-scanner.mts'

const TARGET = 'tools/migration-harness/import-guard-ast.mts'
const ORIGINAL = readFileSync(
  new URL('./fixtures/import-ast-5d154b2e.txt', import.meta.url),
  'utf8',
)
const CHECKED = importScannerLayout(ORIGINAL, TARGET)

test('binds the scanner checks to the exact original parser', () => {
  const unknown = ORIGINAL.replace('200000', '1000')

  expect(importScannerLayout(unknown, TARGET)).toBe(unknown)
  expect(importScannerLayout(ORIGINAL, 'other.mts')).toBe(ORIGINAL)
  expect(CHECKED).not.toBe(ORIGINAL)
  expect(guardedMigrationDifference(ORIGINAL, CHECKED, TARGET)).toBeUndefined()
})

test.each([
  ['200000', '200001'],
  ['512 * 1024', '513 * 1024'],
  ['forbidLoader(compiler, node)\n', 'void node\n'],
  ['source.parseDiagnostics.length', 'false'],
  ['isCompiler(compiler)', 'true'],
  ['node.arguments.length !== 1', 'false'],
])('rejects altered scanner logic at %s', (before, after) => {
  const changed = CHECKED.replace(before, after)

  expect(changed).not.toBe(CHECKED)
  expect(guardedMigrationDifference(ORIGINAL, changed, TARGET)).toBeDefined()
})

test('refuses incomplete compiler APIs and invalid enum tables', () => {
  const noKind = { ...compiler, ScriptKind: null }
  const noLatest = { ...compiler, ScriptTarget: {} }

  for (const invalid of [null, {}, noKind, noLatest]) {
    expect(() => scanImports(invalid, 'sample.ts', '')).toThrow(
      'invalid TypeScript scanner',
    )
  }
})

test('refuses missing and malformed parse diagnostics', () => {
  const createSourceFile = vi.fn()
  const invalid = { ...compiler, createSourceFile }

  for (const result of [{}, { parseDiagnostics: null }]) {
    createSourceFile.mockReturnValueOnce(result)

    expect(() => scanImports(invalid, 'sample.ts', '')).toThrow(
      'missing parser diagnostics',
    )
  }
})
