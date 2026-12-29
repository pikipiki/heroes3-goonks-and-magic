import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { basename, dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'
import {
  sameErasedJsxModule,
  sameErasedModule,
} from './check-erased-module.mts'
import { rewriteMigrationImports } from './rewrite-migration-imports.mts'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const SCHEMA = z.object({
  historical_evidence: z.array(z.string()),
  generated_reproducible: z.array(z.string()),
  third_party: z.array(z.string()),
})

function frozenSources(): Set<string> {
  const serialized = execFileSync(
    process.execPath,
    ['tests/quality/scope-reconcile.mjs', '--javascript-scope'],
    {
      cwd: ROOT,
      encoding: 'utf8',
    },
  )
  const document: unknown = JSON.parse(serialized)
  const scope = SCHEMA.parse(document)
  const paths = [
    ...scope.historical_evidence,
    ...scope.generated_reproducible,
    ...scope.third_party,
  ]

  return new Set(paths)
}

function trackedScripts(): string[] {
  const serialized = execFileSync(
    'git',
    [
      'ls-files',
      '-z',
      '*.mjs',
      '*.mts',
      '*.cjs',
      '*.cts',
      '*.js',
      '*.jsx',
      '*.tsx',
    ],
    {
      cwd: ROOT,
      encoding: 'utf8',
    },
  )

  return serialized.split('\0').filter((path) => path.length > 0)
}

function trackedSource(path: string): string {
  const filename = resolve(ROOT, path)
  if (existsSync(filename)) {
    return readFileSync(filename, 'utf8')
  }

  return execFileSync('git', ['show', ':' + path], {
    cwd: ROOT,
    encoding: 'utf8',
  })
}

function frozenReferences(
  paths: readonly string[],
  names: readonly string[],
  moves: ReadonlyMap<string, string>,
): Set<string> {
  const blocked = new Set<string>()
  for (const path of paths) {
    const filename = resolve(ROOT, path)
    const source = trackedSource(path)
    if (!names.some((name) => source.includes(name))) {
      continue
    }

    const result = rewriteMigrationImports(filename, source, moves)
    for (const original of result.approvals.values()) {
      const predecessor = resolve(dirname(filename), original)
      blocked.add(relative(ROOT, predecessor))
    }
  }

  return blocked
}

export function planMechanicalImports(
  moves: ReadonlyMap<string, string>,
  proposals: ReadonlyMap<string, string>,
): { updates: Map<string, string>; blocked: Set<string> } {
  const frozen = frozenSources()
  const paths = trackedScripts()
  const absolute = new Map<string, string>()
  for (const [source, target] of moves) {
    absolute.set(resolve(ROOT, source), resolve(ROOT, target))
  }

  const archived = paths.filter((path) => frozen.has(path))
  const filenames = Array.from(moves.keys(), (path) => basename(path))
  const blocked = frozenReferences(archived, filenames, absolute)
  for (const source of blocked) {
    absolute.delete(resolve(ROOT, source))
  }

  const updates = new Map<string, string>()
  for (const path of paths) {
    if (frozen.has(path)) {
      continue
    }

    const filename = resolve(ROOT, path)
    const original = trackedSource(path)
    const moved = !blocked.has(path)
    const candidate = moved ? (proposals.get(path) ?? original) : original
    if (!filenames.some((name) => candidate.includes(name))) {
      continue
    }

    const result = rewriteMigrationImports(filename, candidate, absolute)
    if (result.text === candidate) {
      continue
    }

    if (path.endsWith('.d.mts')) {
      updates.set(path, result.text)
      continue
    }

    const annotated = moved && proposals.has(path)
    const hasJsx = path.endsWith('.jsx') || path.endsWith('.tsx')
    const typed = /\.[mc]ts$/u.test(path) || annotated
    const hasNodeTypes = typed && !hasJsx
    const executable = hasNodeTypes
      ? stripTypeScriptTypes(candidate, { mode: 'strip' })
      : candidate
    const compare = hasJsx ? sameErasedJsxModule : sameErasedModule
    if (!compare(executable, result.text, result.approvals)) {
      throw new Error('Le remplacement modifie le programme de ' + path)
    }

    const target = moved ? (moves.get(path) ?? path) : path
    updates.set(target, result.text)
  }

  return { updates, blocked }
}
