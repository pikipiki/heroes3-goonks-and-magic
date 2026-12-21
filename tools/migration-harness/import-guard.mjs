import { createHash } from 'node:crypto'
import { builtinModules } from 'node:module'
import { moduleTarget, reject, repositoryPath } from './import-guard-paths.mjs'
import { scanImports } from './import-guard-ast.mjs'

const preflightBound = 2 * 1024 * 1024
const builtinNames = new Set(
  builtinModules.map((name) => name.replace(/^node:/u, '')),
)
const sha256 = (value) =>
  createHash('sha256').update(value, 'utf8').digest('hex')
const objectKeys = (value, names) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === names.length &&
  names.every((name) => Object.hasOwn(value, name))

function pathSet(paths, { sourceOnly = false, bound = 100000 } = {}) {
  if (!Array.isArray(paths) || paths.length > bound) reject('invalid path list')
  const map = new Set()
  const lowercase = new Set()
  for (const value of paths) {
    const path = repositoryPath(value, sourceOnly)
    if (lowercase.has(path.toLowerCase()))
      reject('duplicate or case-colliding paths')
    map.add(path)
    lowercase.add(path.toLowerCase())
  }
  for (const path of lowercase) {
    const parts = path.split('/')
    for (let index = 1; index < parts.length; index += 1) {
      if (lowercase.has(parts.slice(0, index).join('/')))
        reject('overlapping paths')
    }
  }
  return map
}

function specifierKey(kind, specifier, target) {
  return JSON.stringify([kind, specifier, target])
}

function scanned(ts, path, text, knownPaths) {
  const entries = scanImports(ts, path, text).map(([kind, specifier]) => ({
    kind,
    specifier,
    target: moduleTarget(path, specifier, knownPaths, builtinNames),
  }))
  return entries
}

function explicit(policy, path, knownPaths) {
  if (!Array.isArray(policy) || policy.length > 256)
    reject('invalid explicit import permissions')
  const permissions = new Set()
  for (const entry of policy) {
    if (
      !objectKeys(entry, ['kind', 'specifier']) ||
      !['type', 'static', 'dynamic'].includes(entry.kind)
    )
      reject('invalid import permission schema')
    const key = specifierKey(
      entry.kind,
      entry.specifier,
      moduleTarget(path, entry.specifier, knownPaths, builtinNames),
    )
    if (permissions.has(key)) reject('duplicate import permission')
    permissions.add(key)
  }
  return permissions
}

function baselineEntries(ts, policy, tracked) {
  if (policy.baseline === null) {
    if (tracked.has(policy.path))
      reject('existing file cannot be treated as new')
    return []
  }
  const baseline = policy.baseline
  if (
    !objectKeys(baseline, ['path', 'sha256', 'text']) ||
    !tracked.has(repositoryPath(baseline.path, true)) ||
    typeof baseline.text !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(baseline.sha256) ||
    sha256(baseline.text) !== baseline.sha256
  )
    reject('baseline missing or unbound')
  if (tracked.has(policy.path) && policy.path !== baseline.path)
    reject('cannot overwrite unrelated tracked file')
  return scanned(ts, baseline.path, baseline.text, tracked)
}

function validateFile(ts, policy, candidateText, tracked, knownPaths) {
  const oldImports = baselineEntries(ts, policy, tracked)
  const newImports = scanned(ts, policy.path, candidateText, knownPaths)
  const existing = new Set(
    oldImports.map((entry) =>
      specifierKey(entry.kind, entry.specifier, entry.target),
    ),
  )
  for (const item of oldImports) {
    existing.add(specifierKey('type', item.specifier, item.target))
  }
  const permissions = explicit(policy.allow, policy.path, knownPaths)
  const actual = new Set(
    newImports.map((entry) =>
      specifierKey(entry.kind, entry.specifier, entry.target),
    ),
  )
  for (const key of actual) {
    if (!existing.has(key) && !permissions.has(key))
      reject('candidate import not approved')
  }
  for (const entry of oldImports) {
    if (
      entry.kind !== 'type' &&
      !actual.has(specifierKey(entry.kind, entry.specifier, entry.target))
    )
      reject('baseline runtime import missing or changed')
  }
  return {
    path: policy.path,
    sha256: sha256(candidateText),
    imports: newImports.length,
  }
}

function candidateMap(candidates) {
  if (!Array.isArray(candidates) || candidates.length > 128)
    reject('invalid candidate set')
  pathSet(
    candidates.map((candidate) => {
      if (
        !objectKeys(candidate, ['path', 'text']) ||
        typeof candidate.text !== 'string'
      )
        reject('invalid candidate file')
      return candidate.path
    }),
    { sourceOnly: true, bound: 128 },
  )
  if (
    candidates.reduce(
      (size, item) => size + Buffer.byteLength(item.text, 'utf8'),
      0,
    ) > preflightBound
  )
    reject('candidate batch byte bound')
  return new Map(candidates.map((item) => [item.path, item.text]))
}

function combinedPaths(tracked, expected) {
  return pathSet([...new Set([...tracked, ...expected])])
}

export function validateCandidateImports(ts, manifest, candidates) {
  if (!ts || ts.version !== '5.9.3')
    reject('unexpected TypeScript compiler version')
  if (
    !objectKeys(manifest, ['tracked', 'writes']) ||
    !Array.isArray(manifest.writes) ||
    !manifest.writes.length ||
    manifest.writes.length > 128
  )
    reject('invalid manifest')
  const tracked = pathSet(manifest.tracked)
  const expected = pathSet(
    manifest.writes.map((policy) => {
      if (!objectKeys(policy, ['path', 'baseline', 'allow']))
        reject('invalid write policy')
      return policy.path
    }),
    { sourceOnly: true, bound: 128 },
  )
  const actual = candidateMap(candidates)
  if (
    actual.size !== expected.size ||
    [...expected].some((path) => !actual.has(path))
  )
    reject('candidate write set mismatch')
  if (
    manifest.writes.reduce(
      (size, item) =>
        size +
        (typeof item.baseline?.text === 'string'
          ? Buffer.byteLength(item.baseline.text, 'utf8')
          : 0),
      0,
    ) > preflightBound
  )
    reject('baseline batch byte bound')
  const knownPaths = combinedPaths(tracked, expected)
  return manifest.writes.map((policy) =>
    validateFile(ts, policy, actual.get(policy.path), tracked, knownPaths),
  )
}
