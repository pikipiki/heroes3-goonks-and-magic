import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'
import {
  sameErasedJsxModule,
  sameErasedModule,
} from './check-erased-module.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { rewriteMigrationImports } from './rewrite-migration-imports.mts'

const ERA_CLI_ORIGINAL =
  '36e90bbd290b19bf1fb9358a9dc69ad52f108c74eb0783945aa409e4c78ec3ab'
const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const REGISTRY = 'docs/typescript-migration/inventory-current.json'
const HISTORICAL = 'docs/typescript-migration/inventory-baseline.csv'
const FROZEN = new Set([
  'historical_evidence',
  'generated_reproducible',
  'third_party',
])
const ALLOWED = new Set([
  'active_source',
  'active_tool',
  'active_test',
  'design_prototype',
])
const guardedReplay = z.object({
  originalSha256: z.string().regex(/^[\da-f]{64}$/u),
  candidateSha256: z.string().regex(/^[\da-f]{64}$/u),
  tests: z.number().int().positive(),
  assertionTraceSha256: z.string().regex(/^[\da-f]{64}$/u),
})
const REGISTRY_ENTRY = z.object({
  role: z.string(),
  guardedReplay: guardedReplay.optional(),
})
const INVENTORY = z.record(z.string(), REGISTRY_ENTRY)
const KEY_SEPARATOR = ' '

const ORIGINAL_FILES = new Map<string, string>()

function readOriginal(root: string, revision: string, path: string): string {
  const cacheKey = JSON.stringify([root, revision, path])
  const prior = ORIGINAL_FILES.get(cacheKey)

  if (prior !== undefined) {
    return prior
  }

  const source = readGit(root, ['show', revision + ':' + path])

  if (/^[a-f0-9]{40}$/u.test(revision)) {
    ORIGINAL_FILES.set(cacheKey, source)
  }

  return source
}

interface MigrationCandidate {
  readonly original: string
  readonly before: string
  readonly after: string
  readonly guarded: z.infer<typeof guardedReplay> | undefined
}

function readGit(root: string, args: readonly string[]): string {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
}

function configuredRoles(root: string, revision: string): Map<string, string> {
  const roles = new Map<string, string>()
  const [, ...rows] = readGit(root, ['show', revision + ':' + HISTORICAL])
    .trimEnd()
    .split('\n')
  for (const line of rows) {
    const [path, , , , , role] = line.split(',')
    if (path && role) {
      roles.set(path, role)
    }
  }

  const serialized = readGit(root, ['show', revision + ':' + REGISTRY])
  const decoded: unknown = JSON.parse(serialized)
  for (const [path, { role }] of Object.entries(INVENTORY.parse(decoded))) {
    const prior = roles.get(path)
    if (!prior || !FROZEN.has(prior)) {
      roles.set(path, role)
    }
  }

  return roles
}

function predecessor(destination: string): string {
  if (destination.endsWith('.cts')) {
    return destination.replace(/\.cts$/u, '.cjs')
  }

  if (destination.endsWith('.tsx')) {
    return destination.replace(/\.tsx$/u, '.jsx')
  }

  return destination.replace(/\.mts$/u, '.mjs')
}

function acceptsReplay(role: string, original: string): boolean {
  const supportedTool =
    original.startsWith('scripts/') ||
    original ===
      'tools/migration-harness/child-coverage-merge/eslint-config-alias.mjs' ||
    original === 'tests/quality/restrict-identifier.mjs' ||
    original === 'tests/quality/storybook-pixels.mjs' ||
    original === 'tests/quality/vitest.storybook.config.mjs' ||
    original === 'tests/quality/check-dom-css.mjs' ||
    original === 'tests/quality/check-format.mjs' ||
    original === 'tests/quality/baseline.mjs' ||
    original === 'tests/quality/visual/pixel-tolerance.mjs' ||
    original === 'tests/quality/visual/stability.mjs' ||
    original === 'work/browser-tests/retry-browser-crash.mjs'
  const testedTool = role === 'active_tool' && supportedTool
  const eraCommand =
    role === 'active_source' && original === 'scripts/era-bridge/cli.mjs'
  const testOrTool = role === 'active_test' || testedTool

  return testOrTool || eraCommand
}

export function verifiedMigrationRenames(
  revision: string,
  staged = false,
  root = ROOT,
): ReadonlyMap<string, string> {
  const switches = staged ? ['--cached'] : []
  const changes = readGit(root, [
    'diff',
    ...switches,
    '--name-status',
    '--no-renames',
    '--diff-filter=AD',
    '-z',
    revision,
  ]).split('\0')
  const paths = new Map<string, string>()
  for (let index = 0; index + 1 < changes.length; index += 2) {
    const path = changes[index + 1]
    const status = changes[index]
    if (path && status) {
      paths.set(path, status)
    }
  }

  const pairs = [...paths].filter(([path, status]) => {
    const supported = /\.(?:mts|cts|tsx)$/u.test(path)

    return supported && status === 'A' && paths.get(predecessor(path)) === 'D'
  })
  if (pairs.length === 0) {
    return new Map()
  }

  const exists = readGit(root, [
    'ls-tree',
    '--name-only',
    revision,
    '--',
    HISTORICAL,
    REGISTRY,
  ])
  if (!exists.includes(HISTORICAL) || !exists.includes(REGISTRY)) {
    return new Map()
  }

  const roles = configuredRoles(root, revision)
  const registry = staged
    ? readGit(root, ['show', ':' + REGISTRY])
    : readFileSync(resolve(root, REGISTRY), 'utf8')
  const decoded: unknown = JSON.parse(registry)
  const current = INVENTORY.parse(decoded)
  const candidates = new Map<string, MigrationCandidate>()
  for (const [destination] of pairs) {
    const original = predecessor(destination)
    const role = roles.get(original)
    if (!role || !ALLOWED.has(role)) {
      continue
    }

    const before = readOriginal(root, revision, original)
    const after = staged
      ? readGit(root, ['show', ':' + destination])
      : readFileSync(resolve(root, destination), 'utf8')
    const acceptsProof = acceptsReplay(role, original)
    const guarded = acceptsProof
      ? current[destination]?.guardedReplay
      : undefined

    candidates.set(destination, { original, before, after, guarded })
  }

  return checkCandidates(root, candidates)
}

let previousInputs: string | undefined
let previousRenames: ReadonlyMap<string, string> | undefined

function checkCandidates(
  root: string,
  candidates: Map<string, MigrationCandidate>,
): ReadonlyMap<string, string> {
  const inputs = JSON.stringify([root, ...candidates])

  if (inputs === previousInputs && previousRenames) {
    return new Map(previousRenames)
  }

  const verified = executableRenames(root, candidates)

  previousInputs = inputs
  previousRenames = new Map(verified)

  return verified
}

function contentHash(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

function matchesGuardedReplay(
  before: string,
  rewritten: string,
  after: string,
  guarded: z.infer<typeof guardedReplay>,
  destination: string,
): boolean {
  const legacyHelp =
    destination === 'scripts/era-bridge/cli.mts' &&
    contentHash(before) === ERA_CLI_ORIGINAL
  const expected = legacyHelp
    ? rewritten.replaceAll(
        'node scripts/era-bridge/cli.mjs ',
        'node scripts/era-bridge/cli.mts ',
      )
    : rewritten
  const prior = guarded.originalSha256
  const knownOriginal = [contentHash(before), contentHash(rewritten)].includes(
    prior,
  )
  const knownCandidate = guarded.candidateSha256 === contentHash(after)

  return (
    knownOriginal &&
    knownCandidate &&
    guardedMigrationDifference(expected, after, destination) === undefined
  )
}

function executableRenames(
  root: string,
  candidates: Map<string, MigrationCandidate>,
): ReadonlyMap<string, string> {
  let changed = true
  while (changed) {
    changed = false
    const moves = new Map<string, string>()
    for (const [destination, { original }] of candidates) {
      moves.set(resolve(root, original), resolve(root, destination))
    }

    for (const [
      destination,
      { original, before, after, guarded },
    ] of candidates) {
      const rewritten = rewriteMigrationImports(
        resolve(root, original),
        before,
        moves,
      )
      const compare = destination.endsWith('.tsx')
        ? sameErasedJsxModule
        : sameErasedModule
      const equal = compare(rewritten.text, after)
      const acceptedGuard = !equal && guarded !== undefined

      if (
        !equal &&
        !(
          acceptedGuard &&
          matchesGuardedReplay(
            before,
            rewritten.text,
            after,
            guarded,
            destination,
          )
        )
      ) {
        candidates.delete(destination)
        changed = true
      }
    }
  }

  const verified = new Map<string, string>()
  for (const [destination, { original }] of candidates) {
    verified.set(destination, original)
  }

  return verified
}

export function priorBaselineKeys<Value>(
  reference: Readonly<Record<string, Value>>,
  renames: ReadonlyMap<string, string>,
): Record<string, Value> {
  const destinations = new Map<string, string>()
  for (const [destination, original] of renames) {
    destinations.set(original, destination)
  }

  const previous = { ...reference }
  for (const [entryKey, count] of Object.entries(reference)) {
    const separator = entryKey.indexOf(KEY_SEPARATOR)
    const path = separator < 0 ? entryKey : entryKey.slice(0, separator)
    const destination = destinations.get(path)
    if (destination) {
      const rewritten = destination + entryKey.slice(path.length)
      if (!Object.hasOwn(previous, rewritten)) {
        previous[rewritten] = count
        delete previous[entryKey]
      }
    }
  }

  return previous
}
