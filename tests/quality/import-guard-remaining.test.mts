import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'vitest'
import { moduleTarget } from '../../tools/migration-harness/import-guard-paths.mjs'
import { scanImports } from '../../tools/migration-harness/import-guard-ast.mjs'

const compiler: unknown = createRequire(
  resolve(process.cwd(), 'tests/quality/package.json'),
)('typescript')

const scan: (text: string) => unknown = (text) =>
  scanImports(compiler, 'src/example.ts', text)

test('resolves explicit non-remapped extensions only to their exact tracked paths', () => {
  const tracked = new Set(['src/data.json', 'src/peer.ts', 'src/peer.ts.ts'])
  const builtins = new Set()

  assert.equal(
    moduleTarget('src/example.ts', './data.json', tracked, builtins),
    'src/data.json',
  )
  assert.equal(
    moduleTarget('src/example.ts', './peer.ts', tracked, builtins),
    'src/peer.ts',
  )
  assert.throws(
    () =>
      moduleTarget(
        'src/example.ts',
        './other.ts',
        new Set(['src/other.tsx']),
        builtins,
      ),
    /unknown or ambiguous relative module/,
  )
})

test('distinguishes nested global element access and non-global element access', () => {
  assert.throws(
    () => scan('const value = globalThis["location"][key];'),
    /computed global loader access/,
  )
  assert.deepEqual(scan('const value = local[key][other];'), [])
  assert.deepEqual(
    scan('const value = Reflect.get(local["item"], "value");'),
    [],
  )
})

test('recognizes import.meta as global and allows unrelated object reflection', () => {
  assert.throws(
    () => scan('const value = import.meta[key];'),
    /computed global loader access/,
  )
  assert.throws(
    () => scan('const value = Reflect.get(import.meta, key);'),
    /reflective loader access/,
  )
  assert.deepEqual(
    scan('const value = Reflect.get({ value: 1 }, "value");'),
    [],
  )
})
