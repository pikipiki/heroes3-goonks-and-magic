import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isBrowserFacade } from './browser-facade.mts'
import { isBrowserSource, storedModule } from './browser-module-paths.mts'
import { coveredModules } from './covered-modules.mts'

const roles = new Set([
  'active_source',
  'active_tool',
  'active_test',
  'design_prototype',
  'generated_reproducible',
  'historical_evidence',
  'third_party',
  'removed',
])
const controls = new Set(['vitest', 'facade', 'native', 'emitted'])
const metrics = ['lines', 'statements', 'functions', 'branches']
const active = (role) => role === 'active_source' || role === 'active_tool'
const unique = (values) => [...new Set(values)].sort()
const trackedExtension =
  /(?:\.(?:mjs|jsx|js|cjs)|(?<!\.d|\.types)\.(?:[mc]ts|tsx)|^src\/.+(?<!\.d|\.types)\.ts)$/u
const handwrittenExtension = /\.[cm]?jsx?$/u

export function baselineEntries(csv) {
  const [header, ...lines] = csv.trimEnd().split(/\r?\n/u)
  if (header !== 'path,extension,area,sha256,bytes,disposition')
    throw new Error('Unrecognized historical inventory')
  const entries = {}
  for (const line of lines) {
    const [path, extension, area, digest, bytes, role, ...rest] =
      line.split(',')
    if (
      !path ||
      !extension ||
      !area ||
      !digest ||
      !bytes ||
      !roles.has(role) ||
      rest.length ||
      Object.hasOwn(entries, path)
    ) {
      throw new Error(`Invalid historical inventory row: ${line}`)
    }
    entries[path] = { role, control: active(role) ? 'vitest' : undefined }
  }
  return entries
}

function reviewHint(path) {
  if (/^tests\//u.test(path) || /(?:\.test|\.spec|-e2e)\.[^.]+$/u.test(path))
    return 'test_or_fixture'
  if (
    /^(scripts|work\/browser-tests)\//u.test(path) ||
    path.endsWith('.config.mjs')
  )
    return 'tool_or_evidence'
  if (/^(src|web)\//u.test(path)) return 'possible_active_source'
  return 'review'
}

function validSourceControl(path, control) {
  if (isBrowserSource(path))
    return control === 'emitted' || control === 'facade'

  return control !== 'emitted'
}

function mergeRegistry(historical, current, trackedSet) {
  const entries = new Map(Object.entries(historical))
  const invalidCurrent = []
  for (const [path, entry] of Object.entries(current)) {
    if (
      !trackedExtension.test(path) ||
      !entry ||
      !roles.has(entry.role) ||
      !entry.owner ||
      !entry.evidence ||
      (active(entry.role)
        ? !controls.has(entry.control)
        : entry.control !== undefined) ||
      !validSourceControl(path, entry.control) ||
      (entry.role === 'removed'
        ? trackedSet.has(path) || !Object.hasOwn(historical, path)
        : !trackedSet.has(path))
    ) {
      invalidCurrent.push(path)
      continue
    }
    entries.set(path, entry)
  }
  return { entries, invalidCurrent }
}

export function javascriptScope(tracked, historical, current) {
  const { entries, invalidCurrent } = mergeRegistry(
    historical,
    current,
    new Set(tracked),
  )
  if (invalidCurrent.length)
    throw new Error('Review invalid inventory entries before selecting files')

  const javascript = tracked.filter((file) => handwrittenExtension.test(file))
  const files = javascript.sort()
  const grouped = Map.groupBy(files, (path) => entries.get(path)?.role)
  const unresolved = grouped.get(undefined)
  if (unresolved)
    throw new Error(
      `Reconcile the JavaScript inventory entry for ${unresolved[0]}`,
    )

  const reportable = [...roles].filter((role) => role !== 'removed')
  const folders = reportable.map((role) => [role, grouped.get(role) ?? []])

  return Object.fromEntries(folders)
}

const otherProofs = (entries, trackedSet) =>
  [...entries]
    .filter(
      ([path, entry]) =>
        trackedSet.has(path) &&
        active(entry.role) &&
        entry.control !== 'vitest',
    )
    .map(([path, entry]) => ({ path, control: entry.control }))

function unservedSources(entries, selectedSet, generatedWeb, readModule) {
  const unserved = [...entries]
    .filter(([path, { control }]) => {
      const usesFacade = control === 'facade' && isBrowserSource(path)
      if (control !== 'emitted' && !usesFacade) return false

      const target = storedModule(path, generatedWeb)
      if (entries.get(target)?.role !== 'generated_reproducible') return true
      if (!usesFacade) return !selectedSet.has(target)
      if (!readModule) return true

      return (
        !isBrowserFacade(readModule(path), path) ||
        !isBrowserFacade(readModule(target), target)
      )
    })
    .map(([path]) => path)

  return unserved
}

function checkMeasurements(report, root, paths) {
  const missingMeasurement = []
  const incompleteMeasurement = []
  if (report !== undefined) {
    const lookup = new Map(
      Object.entries(report)
        .filter(([path]) => path !== 'total')
        .map(([path, stats]) => [relative(root, resolve(root, path)), stats]),
    )
    const required = new Set(paths)
    for (const path of required) {
      const stats = lookup.get(path)
      if (!stats) {
        missingMeasurement.push(path)
        continue
      }
      for (const metric of metrics) {
        const value = stats[metric]
        if (
          !value ||
          !Number.isInteger(value.total) ||
          !Number.isInteger(value.covered) ||
          value.total < 0 ||
          value.total !== value.covered ||
          value.pct !== 100 ||
          (['lines', 'statements'].includes(metric) && !value.total)
        )
          incompleteMeasurement.push({ path, metric })
      }
    }
  }
  return {
    missingMeasurement: unique(missingMeasurement),
    incompleteMeasurement,
  }
}

export function reconcileScope({
  tracked,
  historical,
  current,
  selected,
  report,
  root,
  readModule,
}) {
  const trackedSet = new Set(
    tracked.filter((path) => trackedExtension.test(path)),
  )
  const selectedSet = new Set(selected)
  const generatedWeb = tracked.some((path) => path.startsWith('generated/web/'))
  const { entries, invalidCurrent } = mergeRegistry(
    historical,
    current,
    trackedSet,
  )
  const absentRegistry = [...trackedSet]
    .filter((path) => !entries.has(path))
    .sort()
    .map((path) => ({
      path,
      hint: reviewHint(path),
      selected: selectedSet.has(path),
    }))
  const staleRegistry = [...entries]
    .filter(
      ([path, entry]) => !trackedSet.has(path) && entry.role !== 'removed',
    )
    .map(([path]) => path)
  const staleSelection = [...selectedSet].filter(
    (path) => !trackedSet.has(path),
  )
  const missingSelection = [...entries]
    .filter(
      ([path, entry]) =>
        trackedSet.has(path) &&
        active(entry.role) &&
        entry.control === 'vitest' &&
        !selectedSet.has(path),
    )
    .map(([path]) => path)
  const selectedForReview = [...selectedSet].filter((path) => {
    const role = entries.get(path)?.role
    return (
      role !== undefined && !active(role) && role !== 'generated_reproducible'
    )
  })
  const supplementalSelection = [...selectedSet]
    .filter((path) => entries.get(path)?.role === 'generated_reproducible')
    .sort()
  const measurements = checkMeasurements(report, root, [
    ...selectedSet,
    ...missingSelection,
  ])
  const results = {
    invalidCurrent: unique(invalidCurrent),
    absentRegistry,
    staleRegistry: unique(staleRegistry),
    staleSelection: unique(staleSelection),
    missingSelection: unique(missingSelection),
    selectedForReview: unique(selectedForReview),
    unservedSources: unique(
      unservedSources(entries, selectedSet, generatedWeb, readModule),
    ),
    ...measurements,
  }
  return {
    ...results,
    supplementalSelection,
    otherProof: otherProofs(entries, trackedSet),
    coverageReportChecked: report !== undefined,
    ok: Object.values(results).every((items) => items.length === 0),
  }
}

const root = fileURLToPath(new URL('../..', import.meta.url))
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const [flag, reportFile, ...extra] = process.argv.slice(2)
  if (
    extra.length ||
    (flag !== undefined &&
      !(flag === '--coverage' && reportFile) &&
      !(flag === '--javascript-scope' && !reportFile))
  )
    throw new Error(
      'Usage: node tests/quality/scope-reconcile.mjs [--coverage path/to/coverage-summary.json | --javascript-scope]',
    )
  const tracked = execFileSync(
    'git',
    ['ls-files', '-z', '*.[mc]js', '*.[jt]sx', '*.js', '*.[mc]ts', 'src/*.ts*'],
    { cwd: root, encoding: 'utf8' },
  )
    .split('\0')
    .filter(Boolean)
  const registry = resolve(root, 'docs/typescript-migration')
  const loadRegistry = (name) => readFileSync(resolve(registry, name), 'utf8')
  const historical = baselineEntries(loadRegistry('inventory-baseline.csv'))
  const current = JSON.parse(loadRegistry('inventory-current.json'))
  const report = reportFile
    ? JSON.parse(readFileSync(reportFile, 'utf8'))
    : undefined
  if (flag === '--javascript-scope') {
    console.log(
      JSON.stringify(javascriptScope(tracked, historical, current), null, 2),
    )
  } else {
    const results = reconcileScope({
      tracked,
      historical,
      current,
      selected: coveredModules,
      report,
      root,
      readModule: (file) => readFileSync(resolve(root, file), 'utf8'),
    })
    console.log(JSON.stringify(results, null, 2))
    if (!results.ok) process.exitCode = 1
  }
}
