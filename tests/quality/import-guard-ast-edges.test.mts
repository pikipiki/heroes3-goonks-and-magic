import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'vitest'
import { scanImports } from '../../tools/migration-harness/import-guard-ast.mts'

const compiler: unknown = createRequire(
  resolve(process.cwd(), 'tests/quality/package.json'),
)('typescript')

const scan: (text: string, path?: string) => unknown = (
  text,
  path = 'src/example.ts',
) => scanImports(compiler, path, text)

test('allows safe literal and local computed property access and reflection', () => {
  const source = `
    const local = { value: 1 };
    const key = 'value';
    const result = local['value'] + local[key];
    const dotUrl = import.meta.url;
    const bracketUrl = import.meta['url'];
    const reflected = Reflect.get(local, 'value');
  `

  assert.deepEqual(scan(source), [])
  assert.throws(
    () => scan('const unsafe = import.meta["resolve"]'),
    /unsafe import.meta access/,
  )
  assert.throws(
    () => scan('const unsafe = Reflect.get(local, "require")'),
    /reflective loader access/,
  )
  assert.throws(
    () => scan('const unsafe = globalThis.location[key]'),
    /computed global loader access/,
  )
})

test('blocks import attributes and option arguments in unreviewed declarations', () => {
  assert.throws(
    () => scan('export { value } from "pkg" with { type: "json" };'),
    /export attributes need separate review/,
  )
  assert.throws(
    () => scan('const value = import("pkg", { with: { type: "json" } });'),
    /dynamic import options need separate review/,
  )
  assert.throws(
    () => scan('type Value = import(Path).T;'),
    /nonliteral import type/,
  )
  assert.throws(
    () =>
      scan(
        'type Value = import("pkg", { with: { "resolution-mode": "import" } }).T;',
      ),
    /import type attributes need separate review/,
  )
})

test('recognizes JSDoc import tags and JSX/TSX syntax using the specified script kind', () => {
  assert.deepEqual(
    scan(
      '/** @import { Value } from "pkg" */\nexport const item = 1;',
      'src/example.js',
    ),
    [['type', 'pkg']],
  )
  assert.deepEqual(
    scan(
      'import Widget from "pkg"; const component = <Widget />;',
      'src/example.jsx',
    ),
    [['static', 'pkg']],
  )
  assert.deepEqual(
    scan(
      'import Widget from "pkg"; const component: unknown = <Widget />;',
      'src/example.tsx',
    ),
    [['static', 'pkg']],
  )
})
