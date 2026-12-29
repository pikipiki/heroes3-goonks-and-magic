import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'
import { sameErasedModule } from './check-erased-module.mts'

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
const REGISTRY_ENTRY = z.object({ role: z.string() })
const INVENTORY = z.record(z.string(), REGISTRY_ENTRY)
const KEY_SEPARATOR = ' '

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

  const added = [...paths].filter(
    ([path, status]) => path.endsWith('.mts') && status === 'A',
  )
  const pairs = added.filter(
    ([path]) => paths.get(path.replace(/\.mts$/u, '.mjs')) === 'D',
  )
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
  const renames = new Map<string, string>()
  for (const [destination] of pairs) {
    const original = destination.replace(/\.mts$/u, '.mjs')
    const role = roles.get(original)
    if (!role || !ALLOWED.has(role)) {
      continue
    }

    const before = readGit(root, ['show', revision + ':' + original])
    const after = staged
      ? readGit(root, ['show', ':' + destination])
      : readFileSync(resolve(root, destination), 'utf8')
    if (sameErasedModule(before, after)) {
      renames.set(destination, original)
    }
  }

  return renames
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
