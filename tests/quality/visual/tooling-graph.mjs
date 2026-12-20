import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const roots = [
  'work/browser-tests/material-screen-matrix-e2e.mjs',
  'tests/quality/compare-screen-matrix.mjs',
  'tests/quality/visual/matrix-plan.mjs',
]

export const externalInputs = [
  ['mod/tum-era/content/translation/', ['mithril-prices']],
  ['mod/wake-of-gods/Mods/mapSupport/Content/', ['campaign-media']],
]

function relativeImports(root, file) {
  const source = readFileSync(join(root, file), 'utf8')
  const specifiers = [
    ...source.matchAll(
      /(?:from\s*|import\s*\(\s*|import\s+)['"](\.{1,2}\/[^'"]+)['"]/g,
    ),
  ].map((match) => match[1])
  return specifiers
    .map((specifier) => relative(root, resolve(root, dirname(file), specifier)))
    .filter(
      (path) => !path.includes('node_modules') && existsSync(join(root, path)),
    )
}

function reachable(root, starts, stop = new Set()) {
  const seen = new Set()
  const pending = [...starts]
  while (pending.length) {
    const file = pending.pop()
    if (seen.has(file)) continue
    seen.add(file)
    for (const next of relativeImports(root, file)) {
      if (!stop.has(next)) pending.push(next)
    }
  }
  return seen
}

export async function caseModuleSuites(root, suites) {
  const owners = new Map()
  for (const [suite, cases] of Object.entries(suites)) {
    for (const entry of cases) owners.set(entry, suite)
  }
  const result = new Map()
  const directory = join(root, 'work/browser-tests')
  const { readdirSync } = await import('node:fs')
  for (const name of readdirSync(directory)) {
    if (!name.endsWith('-screen-cases.mjs')) continue
    const file = `work/browser-tests/${name}`
    const module = await import(join(root, file))
    const found = new Set()
    for (const value of Object.values(module)) {
      if (!Array.isArray(value)) continue
      for (const entry of value) {
        if (owners.has(entry)) found.add(owners.get(entry))
      }
    }
    if (found.size) result.set(file, [...found])
  }
  return result
}

export function toolingIndex(root, caseSuites) {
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
  const suitesByFile = new Map()
  for (const file of scoped) {
    for (const reached of reachable(root, [file], full)) {
      const suites = new Set(suitesByFile.get(reached) ?? [])
      for (const suite of caseSuites.get(file)) suites.add(suite)
      suitesByFile.set(reached, [...suites])
    }
  }
  return { full, suitesByFile }
}

export function classifyTooling(path, index) {
  if (index.full.has(path)) return 'full'
  if (index.suitesByFile.has(path)) return index.suitesByFile.get(path)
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
