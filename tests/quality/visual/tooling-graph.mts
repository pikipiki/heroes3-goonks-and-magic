import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

import { required } from '../../../src/browser/required-value.mts'
import type { MatrixCase } from '../../../work/browser-tests/material-screen-cases.mjs'
import type {
  ScreenSuites,
  ToolingIndex,
  ExternalInputs,
} from './tooling-graph.types.mts'
export type { ScreenSuites, ToolingIndex } from './tooling-graph.types.mts'
declare const Object: {
  entries: typeof globalThis.Object.entries
  values(input: NonNullable<unknown>): unknown[]
}
declare const Array: {
  isArray(input: unknown): input is readonly unknown[]
}
const roots: [string, string, string] = [
  'work/browser-tests/material-screen-matrix-e2e.mjs',
  'tests/quality/compare-screen-matrix.mjs',
  'tests/quality/visual/matrix-plan.mjs',
]

export const externalInputs: ExternalInputs = [
  ['mod/tum-era/content/translation/', ['mithril-prices']],
  ['mod/wake-of-gods/Mods/mapSupport/Content/', ['campaign-media']],
]

function relativeImports(root: string, file: string): string[] {
  const source = readFileSync(join(root, file), 'utf8')
  const specifiers = [
    ...source.matchAll(
      /(?:from\s*|import\s*\(\s*|import\s+)['"](\.{1,2}\/[^'"]+)['"]/g,
    ),
  ].map((match) => required(match[1], 'import specifier'))

  return specifiers
    .map((specifier) => relative(root, resolve(root, dirname(file), specifier)))
    .filter(
      (path) => !path.includes('node_modules') && existsSync(join(root, path)),
    )
}

function reachable(
  root: string,
  starts: readonly string[],
  stop: ReadonlySet<string> = new Set<string>(),
): Set<string> {
  const seen = new Set<string>()
  const pending = [...starts]
  while (pending.length) {
    const file = required(pending.pop(), 'pending module')
    if (seen.has(file)) continue

    seen.add(file)
    for (const next of relativeImports(root, file)) {
      if (!stop.has(next)) pending.push(next)
    }
  }

  return seen
}

export async function caseModuleSuites(
  root: string,
  suites: ScreenSuites | Readonly<Record<string, readonly MatrixCase[]>>,
): Promise<Map<string, string[]>> {
  const owners = new Map<unknown, string>()
  for (const [suite, cases] of Object.entries(suites)) {
    for (const entry of cases) owners.set(entry, suite)
  }

  const result = new Map<string, string[]>()
  const directory = join(root, 'work/browser-tests')
  const { readdirSync } = await import('node:fs')
  for (const name of readdirSync(directory)) {
    if (!name.endsWith('-screen-cases.mjs')) continue

    const file = `work/browser-tests/${name}`
    const module: unknown = await import(join(root, file))
    if (module === undefined || module === null) {
      throw new Error('Invalid module')
    }

    const found = new Set<string>()
    for (const value of Object.values(module)) {
      if (!Array.isArray(value)) continue

      for (const entry of value) {
        if (owners.has(entry))
          found.add(required(owners.get(entry), 'screen suite'))
      }
    }

    if (found.size) result.set(file, [...found])
  }

  return result
}

export function toolingIndex(
  root: string,
  caseSuites: ReadonlyMap<string, readonly string[]>,
): ToolingIndex {
  const runner = roots[0]
  const direct = new Set(relativeImports(root, runner))
  const alwaysFull = new Set(
    [...caseSuites.keys()].filter(
      (file) =>
        direct.has(file) ||
        file === 'work/browser-tests/material-screen-cases.mjs',
    ),
  )
  const scoped = new Set(
    [...caseSuites.keys()].filter((file) => !alwaysFull.has(file)),
  )
  const full = reachable(root, roots, scoped)
  const suitesByFile = new Map<string, string[]>()
  for (const file of scoped) {
    for (const reached of reachable(root, [file], full)) {
      const suites = new Set(suitesByFile.get(reached) ?? [])
      for (const suite of required(caseSuites.get(file), 'file suites'))
        suites.add(suite)

      suitesByFile.set(reached, [...suites])
    }
  }

  return { full, suitesByFile }
}

export function classifyTooling(
  path: string,
  index: ToolingIndex,
): 'full' | 'neutral' | readonly string[] {
  if (index.full.has(path)) return 'full'

  if (index.suitesByFile.has(path))
    return required(index.suitesByFile.get(path), 'indexed suites')

  for (const [prefix, suites] of externalInputs) {
    if (path.startsWith(prefix)) return suites
  }

  if (
    /^(scripts\/build-ui|package(-lock)?\.json$|pnpm-(lock|workspace)\.yaml$)/.test(
      path,
    )
  )
    return 'full'

  if (
    /^tests\/quality\/(?:package(-lock)?\.json|pnpm-(lock|workspace)\.yaml)$/.test(
      path,
    )
  )
    return 'full'

  if (path.startsWith('work/browser-tests/') && !/\.m?js$/.test(path)) {
    return 'full'
  }

  return 'neutral'
}
