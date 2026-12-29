import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'vitest'
import { validateCandidateImports } from '../../tools/migration-harness/import-guard.mjs'

type ImportPermission = { kind: string; specifier: string }
type Candidate = { path: string; text: string }
type Baseline = { path: string; sha256: string; text: string }
type ConfiguredWritePolicy = {
  path: string
  baseline: Baseline
  allow: ImportPermission[]
}
type ConfiguredManifest = { tracked: string[]; writes: [ConfiguredWritePolicy] }

const compiler: unknown = createRequire(
  resolve(process.cwd(), 'tests/quality/package.json'),
)('typescript')

const hash: (text: string) => string = (text) =>
  createHash('sha256').update(text, 'utf8').digest('hex')

const source = 'src/base.mjs'
const destination = 'src/base.mts'
const paths = [source, 'src/peer.mjs', 'shared/types.ts', 'outside.mjs']
const original = 'import { item } from "pkg"; export const result = item;'

function permission(kind: string, specifier: string): ImportPermission {
  return { kind, specifier }
}

function configuration(
  before: string = original,
  allow: ImportPermission[] = [],
  tracked: string[] = paths,
): ConfiguredManifest {
  return {
    tracked,
    writes: [
      {
        path: destination,
        baseline: { path: source, sha256: hash(before), text: before },
        allow,
      },
    ],
  }
}

function candidate(text: string): Candidate[] {
  return [{ path: destination, text }]
}

function validate(
  text: string,
  before: string = original,
  allow: ImportPermission[] = [],
  tracked: string[] = paths,
): ReturnType<typeof validateCandidateImports> {
  return validateCandidateImports(
    compiler,
    configuration(before, allow, tracked),
    candidate(text),
  )
}

function rejected(
  text: string,
  before: string = original,
  allow: ImportPermission[] = [],
  tracked: string[] = paths,
): void {
  assert.throws(() => validate(text, before, allow, tracked))
}

test('preserves baseline runtime, allows exact approved declaration type imports', () => {
  const text = `${original}\nimport type { Label } from "pkg/types"; export type T = Label;`

  assert.deepEqual(
    validate(text, original, [permission('type', 'pkg/types')]),
    [{ path: destination, sha256: hash(text), imports: 2 }],
  )
  rejected(text)
  rejected(`${original}\nimport {Label} from "pkg/types";`, original, [
    permission('type', 'pkg/types'),
  ])
  rejected(`${original}\nimport {type Label} from "pkg/types";`, original, [
    permission('type', 'pkg/types'),
  ])
  rejected('import type { item } from "pkg"; export type T = item;')
  rejected('export const result = 1;')
})

test('classifies side effects, export from, import types and dynamic imports', () => {
  const baseline =
    'import "pkg"; export {value} from "pkg/peer"; const item = import("./peer.mjs");'
  const text = `${baseline}\nexport type { Label } from "pkg/types"; type Ref = typeof import("pkg/peer");`

  assert.equal(
    validate(text, baseline, [permission('type', 'pkg/types')])[0].imports,
    5,
  )
  rejected(`${baseline}\nexport * from "unreviewed";`, baseline)
  rejected(
    'import "pkg"; export {value} from "pkg/peer"; import "./peer.mjs";',
    baseline,
  )
  rejected(`${baseline}\nconst late = import("./peer.mjs" + suffix);`, baseline)
  assert.equal(
    validate(`${original}\nconst late = import(\`./peer.mjs\`);`, original, [
      permission('dynamic', './peer.mjs'),
    ])[0].imports,
    2,
  )
})

test('checks import type references in JavaScript JSDoc', () => {
  const baseline =
    '/** @typedef {import("pkg").Value} Value */\nexport const item = 1;'
  const policy = {
    tracked: [source],
    writes: [
      {
        path: source,
        baseline: { path: source, text: baseline, sha256: hash(baseline) },
        allow: [],
      },
    ],
  }

  assert.equal(
    validateCandidateImports(compiler, policy, [
      { path: source, text: baseline },
    ])[0].imports,
    1,
  )

  const newer =
    baseline +
    '\n/** @type {import("unreviewed").Value} */\nexport const another = 2;'

  assert.throws(
    () =>
      validateCandidateImports(compiler, policy, [
        { path: source, text: newer },
      ]),
    /not approved/,
  )
})

test('blocks unknown, ambiguous, escaping and non-repository imports', () => {
  for (const specifier of [
    '../../outside.mjs',
    './missing.mjs',
    '/tmp/escape.js',
    'C:/escape.js',
    'file:///tmp/escape.js',
    'data:text/javascript,1',
    'https://example.test/x',
    './%2e%2e/x',
    './dir/../peer.mjs',
    './peer.mjs?raw',
    '#alias',
    'pkg/../other',
  ]) {
    rejected(`${original}\nimport ${JSON.stringify(specifier)};`, original, [
      permission('static', specifier),
    ])
  }

  rejected(
    `${original}\nimport "./peer.mjs";`,
    original,
    [permission('static', './peer.mjs')],
    [...paths, 'src/peer.mts'],
  )
  assert.equal(
    validate(
      `${original}\nimport type { Some } from "../shared/types.js";`,
      original,
      [permission('type', '../shared/types.js')],
    )[0].imports,
    2,
  )
  assert.equal(
    validate(`${original}\nimport "node:path";`, original, [
      permission('static', 'node:path'),
    ])[0].imports,
    2,
  )
  rejected(`${original}\nimport "node:no_such_builtin";`, original, [
    permission('static', 'node:no_such_builtin'),
  ])
})

test('rejects loader syntax, indirect loader references and nonliteral dynamic imports', () => {
  const snippets = [
    'require("pkg")',
    'module["require"]("pkg")',
    'eval("x")',
    'const call = Function',
    'new Function("x")',
    'const loader = process.getBuiltinModule',
    'globalThis[flag]("pkg")',
    'Reflect.get(window, flag)',
    'import(variable)',
    'import.meta.resolve("pkg")',
    'importScripts("foo")',
    'new Worker("foo.js")',
    'import x = require("pkg");',
    'export = true;',
    'declare module "pkg" {}',
    'const value = thing["constructor"]',
    'const value = a.constructor',
  ]

  for (const snippet of snippets) rejected(`${original}\n${snippet}`)

  rejected(`${original}\nimport "node:module";`, original, [
    permission('static', 'node:module'),
  ])
  rejected(`/// <reference path="../shared/types.ts" />\n${original}`)
  rejected(`${original}\nimport { broken from "pkg";`)
  rejected(original + '\ud800')
  rejected(`${original}\nimport "pkg" with { type: "json" };`)
})

test('checks exact output paths, trusted baseline bytes and new-file policy', () => {
  const manifest = configuration()

  assert.throws(
    () =>
      validateCandidateImports(compiler, manifest, [
        { path: 'src/other.ts', text: original },
      ]),
    /write set/,
  )
  assert.throws(
    () =>
      validateCandidateImports(compiler, manifest, [
        ...candidate(original),
        ...candidate(original),
      ]),
    /duplicate/,
  )

  for (const path of [
    '../src/a.ts',
    '/tmp/x.ts',
    'src\\x.ts',
    'src/.git/a.ts',
    'src/.GIT/a.ts',
    'src/Node_Modules/a.ts',
    'src/a.json',
  ]) {
    assert.throws(() =>
      validateCandidateImports(compiler, manifest, [{ path, text: original }]),
    )
  }

  assert.throws(
    () =>
      validateCandidateImports(
        compiler,
        { ...manifest, tracked: [...paths, 'SRC/base.mjs'] },
        candidate(original),
      ),
    /case-colliding/,
  )

  const changed = configuration()

  changed.writes[0].baseline.sha256 = 'a'.repeat(64)
  assert.throws(
    () => validateCandidateImports(compiler, changed, candidate(original)),
    /unbound/,
  )

  const fresh = {
    tracked: paths,
    writes: [
      {
        path: 'src/new.ts',
        baseline: null,
        allow: [permission('static', 'pkg')],
      },
    ],
  }

  assert.equal(
    validateCandidateImports(compiler, fresh, [
      { path: 'src/new.ts', text: original },
    ])[0].imports,
    1,
  )
  assert.throws(
    () =>
      validateCandidateImports(
        compiler,
        { ...fresh, tracked: [...paths, 'src/new.ts'] },
        [{ path: 'src/new.ts', text: original }],
      ),
    /existing file/,
  )
})

test('rejects baseline relative resolution changes during moves', () => {
  const baseline = 'import "./peer.mjs";'
  const policy = {
    tracked: [...paths, 'other/peer.mjs'],
    writes: [
      {
        path: 'other/base.mts',
        baseline: { path: source, text: baseline, sha256: hash(baseline) },
        allow: [],
      },
    ],
  }

  assert.throws(
    () =>
      validateCandidateImports(compiler, policy, [
        { path: 'other/base.mts', text: baseline },
      ]),
    /not approved/,
  )
})
