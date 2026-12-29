import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'vitest'
import { validateCandidateImports } from '../../tools/migration-harness/import-guard.mjs'
import {
  moduleTarget,
  repositoryPath,
} from '../../tools/migration-harness/import-guard-paths.mjs'

type Permission = {
  kind: string
  specifier: string
  extra?: boolean
}

type Baseline = {
  path: string
  sha256: string
  text: string
}

type WritePolicy = {
  path: string
  baseline: Baseline
  allow: Permission[] | null
}

type Manifest = {
  tracked: string[]
  writes: [WritePolicy]
}

const compiler: unknown = createRequire(
  resolve(process.cwd(), 'tests/quality/package.json'),
)('typescript')

const hash: (text: string) => string = (text) =>
  createHash('sha256').update(text, 'utf8').digest('hex')

const text = 'export const value = 1;'
const destination = 'src/base.mts'
const source = 'src/base.mjs'
const baseline = { path: source, sha256: hash(text), text }

const manifest: () => Manifest = () => ({
  tracked: [source, 'src/peer.mjs'],
  writes: [{ path: destination, baseline: { ...baseline }, allow: [] }],
})

const candidates: () => { path: string; text: string }[] = () => [
  { path: destination, text },
]

const validate: (
  plan: unknown,
  files?: unknown,
  typeScript?: unknown,
) => ReturnType<typeof validateCandidateImports> = (
  plan,
  files = candidates(),
  typeScript = compiler,
) => validateCandidateImports(typeScript, plan, files)

function checkPolicy(update: (plan: Manifest) => void, reason: RegExp): void {
  const plan = manifest()

  update(plan)
  assert.throws(() => validate(plan), reason)
}

test('resolves extensionless files and index modules without ambiguous choices', () => {
  const tracked = new Set(['src/peer.ts', 'src/nested/index.mts'])
  const builtins = new Set(['path'])

  assert.equal(
    moduleTarget(destination, './peer', tracked, builtins),
    'src/peer.ts',
  )
  assert.equal(
    moduleTarget(destination, './nested', tracked, builtins),
    'src/nested/index.mts',
  )
  assert.throws(
    () =>
      moduleTarget(
        destination,
        './peer',
        new Set(['src/peer.ts', 'src/peer/index.ts']),
        builtins,
      ),
    /unknown or ambiguous/,
  )
  assert.equal(repositoryPath('src/peer.mts', true), 'src/peer.mts')
})

test('rejects unsafe path segments and invalid nested specifiers before resolution', () => {
  for (const specifier of ['pkg/Prototype', '@scope/pkg/Node_Modules']) {
    assert.throws(
      () => moduleTarget(destination, specifier, new Set(), new Set()),
      /unsafe bare module segment/,
    )
  }

  for (const specifier of [
    './nested//peer',
    './prototype/peer',
    './path:peer',
  ]) {
    assert.throws(
      () => moduleTarget(destination, specifier, new Set(), new Set()),
      /invalid relative module/,
    )
  }

  assert.equal(
    moduleTarget(destination, '@scope/pkg/sub', new Set(), new Set()),
    '@scope/pkg/sub',
  )
})

test('rejects malformed or overlapping path inventories', () => {
  checkPolicy((plan: { tracked: string[] | null }) => {
    plan.tracked = null
  }, /invalid path list/)
  checkPolicy((plan: { tracked: string[] }) => {
    plan.tracked.push('src')
  }, /overlapping paths/)
  checkPolicy((plan: { tracked: string[] }) => {
    plan.tracked.push('src/base.mts/details.ts')
  }, /overlapping paths/)
})

test('validates explicit import permission schemas and rejects duplicate permissions', () => {
  checkPolicy((plan: { writes: [{ allow: Permission[] | null }] }) => {
    plan.writes[0].allow = null
  }, /invalid explicit import permissions/)
  checkPolicy((plan: { writes: [{ allow: Permission[] | null }] }) => {
    plan.writes[0].allow = [{ kind: 'runtime', specifier: 'pkg' }]
  }, /invalid import permission schema/)
  checkPolicy((plan: { writes: [{ allow: Permission[] | null }] }) => {
    plan.writes[0].allow = [{ kind: 'static', specifier: 'pkg', extra: true }]
  }, /invalid import permission schema/)
  checkPolicy((plan: { writes: [{ allow: Permission[] | null }] }) => {
    plan.writes[0].allow = [
      { kind: 'static', specifier: 'pkg' },
      { kind: 'static', specifier: 'pkg' },
    ]
  }, /duplicate import permission/)
})

test('prevents a valid baseline replacing an unrelated tracked file', () => {
  const plan = manifest()

  plan.writes[0].path = 'src/peer.mjs'
  assert.throws(
    () => validate(plan, [{ path: 'src/peer.mjs', text }]),
    /cannot overwrite unrelated tracked file/,
  )

  const unchanged = {
    tracked: [source],
    writes: [{ path: source, baseline, allow: [] }],
  }

  assert.deepEqual(validate(unchanged, [{ path: source, text }]), [
    { path: source, sha256: hash(text), imports: 0 },
  ])
})

test('checks manifest, compiler and candidate schemas before scanning source', () => {
  assert.throws(
    () => validate(manifest(), candidates(), { version: '0.0.0' }),
    /unexpected TypeScript compiler version/,
  )
  assert.throws(() => validate(null), /invalid manifest/)
  assert.throws(() => validate({ tracked: [], writes: [] }), /invalid manifest/)
  assert.throws(
    () => validate({ tracked: [], writes: [null] }),
    /invalid write policy/,
  )
  assert.throws(() => validate(manifest(), null), /invalid candidate set/)
  assert.throws(
    () => validate(manifest(), [{ path: destination, text: 10 }]),
    /invalid candidate file/,
  )
  assert.throws(
    () => validate(manifest(), [{ path: destination, text, extra: true }]),
    /invalid candidate file/,
  )
})

test('enforces total byte bounds separately on candidate and baseline batches', () => {
  const individual = ' '.repeat(450000)
  const writePaths = Array.from(
    { length: 5 },
    (unused, index) => `src/new${index}.ts`,
  )
  const newPlan = {
    tracked: [],
    writes: writePaths.map((path) => ({ path, baseline: null, allow: [] })),
  }

  assert.throws(
    () =>
      validate(
        newPlan,
        writePaths.map((path) => ({ path, text: individual })),
      ),
    /candidate batch byte bound/,
  )

  const before = writePaths.map((path) => path.replace('.ts', '.js'))
  const existingPlan = {
    tracked: before,
    writes: writePaths.map((path, index) => ({
      path,
      baseline: {
        path: before[index],
        sha256: hash(individual),
        text: individual,
      },
      allow: [],
    })),
  }

  assert.throws(
    () =>
      validate(
        existingPlan,
        writePaths.map((path) => ({ path, text })),
      ),
    /baseline batch byte bound/,
  )
})
