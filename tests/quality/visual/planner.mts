import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  screenCases,
  supplementalScreenSuites,
} from '../../../work/browser-tests/material-screen-cases.mjs'
import {
  analyzeImpact,
  buildDependencyMap,
  openDependencyMap,
} from './dependency-map.mts'
import {
  engines,
  imageFile,
  languages,
  matrixSuites,
  screenGroups,
  screenInventory,
  suiteFormats,
} from './matrix-plan.mjs'
import { caseModuleSuites, toolingIndex } from './tooling-graph.mts'
import {
  cacheRoot,
  captureFingerprint,
  fileChanges,
  resolveBase,
} from './workspace.mts'

import { required } from '../../../src/browser/required-value.mts'
import { readCaptureRecord, readDependencies } from './queue-schema.mts'
import type {
  MapMetadata,
  OpenDependencyMap,
  CaptureDependencies,
} from './dependency-map.types.mts'
import type {
  RebuiltMap,
  PlanOptions,
  CapturePlan,
  PlannedImpact,
  ImpactRequest,
  CaptureVariant,
  ScreenGroups,
  CaptureJobs,
  JobSelection,
  CaptureFilters,
} from './planner.types.mts'

function variantsPerScreen(suite: string, screen: string): number {
  const format = Object.values(suiteFormats(suite)).find(({ screens }) =>
    screens.includes(screen),
  )

  return format ? format.widths.length * languages.length * engines.length : 0
}

export function rebuildMap(
  baselineDir: string,
  metadata: MapMetadata,
): RebuiltMap {
  const records: CaptureDependencies[] = []
  for (const suite of existsSync(baselineDir) ? readdirSync(baselineDir) : []) {
    const directory = join(baselineDir, suite)
    if (!statSync(directory).isDirectory()) continue

    for (const file of readdirSync(directory)) {
      if (!file.startsWith('deps-')) continue

      const record = readCaptureRecord(join(directory, file))
      records.push({
        suite,
        image: file.slice(5).replace(/\.json$/, '.png'),
        ...record,
      })
    }
  }

  const map = buildDependencyMap(records, screenInventory(), metadata)
  writeFileSync(join(baselineDir, 'dependency-map.json'), JSON.stringify(map))

  return map
}

export function loadCompleteMap(baselineDir: string): OpenDependencyMap | null {
  const file = join(baselineDir, 'dependency-map.json')
  if (!existsSync(file)) return null

  const map = openDependencyMap(readDependencies(file))
  for (const [key, entry] of map.screens) {
    const [suite, ...rest] = key.split('/')
    if (
      entry.variants <
      variantsPerScreen(required(suite, 'suite'), rest.join('/'))
    )
      map.screens.delete(key)
  }

  return map
}

function fallbackMap(fingerprintDir: string, sha: string): string | null {
  if (!existsSync(fingerprintDir)) return null

  const candidates = readdirSync(fingerprintDir)
    .filter(
      (entry) =>
        entry !== sha &&
        existsSync(join(fingerprintDir, entry, 'dependency-map.json')),
    )
    .map((entry) => ({
      entry,
      time: statSync(join(fingerprintDir, entry, 'dependency-map.json'))
        .mtimeMs,
    }))
    .sort((left, right) => right.time - left.time)

  return candidates[0]?.entry ?? null
}

function everyScreen(
  allKeys: string[],
  reason: string,
  label: string,
): PlannedImpact {
  return {
    full: true,
    fullReasons: [reason],
    screens: new Map(allKeys.map((key) => [key, [label]])),
    ignored: [],
    neutral: [],
  }
}

function computeImpact(
  root: string,
  { mode, workspace, log }: ImpactRequest,
): PlannedImpact {
  const { inventory, allKeys, fingerprintDir, baselineDir, resolved } =
    workspace
  if (mode === 'full') {
    return everyScreen(allKeys, 'version complète demandée', 'version complète')
  }

  let map = loadCompleteMap(baselineDir)
  let mapSha: string | null = resolved.sha
  if (!map) {
    mapSha = fallbackMap(fingerprintDir, resolved.sha)
    map = mapSha ? loadCompleteMap(join(fingerprintDir, mapSha)) : null
  }

  if (!map || mapSha === null) {
    return everyScreen(
      allKeys,
      'aucune carte de dépendances : la version complète la construit',
      'pas de carte',
    )
  }

  const changes = fileChanges(root, mapSha)
  if (mapSha !== resolved.sha) {
    log(
      `Carte de ${mapSha.slice(0, 10)} réutilisée : les écarts avec la référence ${resolved.sha.slice(0, 10)} sont aussi analysés.`,
    )
    changes.push(...fileChanges(root, mapSha, resolved.sha))
  }

  const impact: PlannedImpact = analyzeImpact({
    map,
    changes,
    inventory,
    tooling: workspace.tooling,
  })
  impact.mapSha = mapSha
  impact.changedFiles = [...new Set(changes.map(({ path }) => path))]

  return impact
}

const keep = <Value,>(
  value: Value,
  list: readonly Value[] | undefined,
): boolean => !list?.length || list.includes(value)

function captureJobs(
  variant: CaptureVariant,
  baselineDir: string,
): CaptureJobs {
  const { suite, format, width, language, engine, group, suffix } = variant
  const jobId = `${suite}~${format}-${width}-${language}-${engine}${suffix}`
  const images = group.map((screen) =>
    imageFile(engine, screen, language, width),
  )
  const common = {
    suite,
    format,
    width,
    language,
    engine,
    screens: group,
    images,
    status: 'pending',
    attempts: 0,
    history: [],
  }
  const cached = images.every((image) =>
    existsSync(join(baselineDir, suite, image)),
  )
  const reference: CaptureJobs = cached
    ? []
    : [{ ...common, id: `ref~${jobId}`, kind: 'capture', source: 'reference' }]

  return [
    ...reference,
    {
      ...common,
      id: jobId,
      kind: 'capture',
      source: 'candidate',
      needs: reference.map(({ id: referenceId }) => referenceId),
    },
  ]
}

function* variants(
  suite: string,
  format: string,
  widths: readonly number[],
  groups: ScreenGroups,
  filters: CaptureFilters,
): Generator<CaptureVariant> {
  for (const { screens: group, suffix } of groups) {
    for (const width of widths.filter((item) => keep(item, filters.widths))) {
      for (const language of languages.filter((item) =>
        keep(item, filters.languages),
      )) {
        for (const engine of engines.filter((item) =>
          keep(item, filters.engines),
        )) {
          yield { suite, format, width, language, engine, group, suffix }
        }
      }
    }
  }
}

function buildJobs(
  impact: PlannedImpact,
  filters: CaptureFilters,
  baselineDir: string,
): JobSelection {
  const jobs = []
  const skipped = new Set<string>()
  for (const suite of matrixSuites.filter((item) =>
    keep(item, filters.suites),
  )) {
    for (const [format, { screens, widths }] of Object.entries(
      suiteFormats(suite),
    )) {
      const selected = screens.filter((screen) => {
        if (!keep(screen, filters.screens)) return false

        if (impact.screens.has(`${suite}/${screen}`)) return true

        skipped.add(`${suite}/${screen}`)

        return false
      })
      const groups = screenGroups(selected)
      for (const variant of variants(suite, format, widths, groups, filters)) {
        jobs.push(...captureJobs(variant, baselineDir))
      }
    }
  }

  return { jobs, skipped: [...skipped] }
}

export async function planRun(
  root: string,
  { mode, base, filters = {}, log = console.log }: PlanOptions,
): Promise<CapturePlan> {
  const resolved = resolveBase(root, base)
  const caseSuites = await caseModuleSuites(root, {
    gameplay: screenCases,
    ...supplementalScreenSuites,
  })
  const tooling = toolingIndex(root, caseSuites)
  const fingerprint = captureFingerprint(root, tooling)
  const fingerprintDir = join(cacheRoot(), 'baseline', fingerprint)
  const baselineDir = join(fingerprintDir, resolved.sha)
  const inventory = screenInventory()
  const allKeys = Object.entries(inventory).flatMap(([suite, screens]) =>
    screens.map((screen) => `${suite}/${screen}`),
  )
  const workspace = {
    inventory,
    allKeys,
    fingerprintDir,
    baselineDir,
    resolved,
    tooling,
  }
  const impact = computeImpact(root, { mode, workspace, log })
  const { jobs, skipped } = buildJobs(impact, filters, baselineDir)

  return {
    jobs,
    context: {
      root,
      mode,
      base: resolved,
      fingerprint,
      baselineDir,
      matrixRunner: join(
        root,
        'work/browser-tests/material-screen-matrix-e2e.mjs',
      ),
      jobTimeoutMs: 15 * 60 * 1000,
      filters,
    },
    impact: {
      full: impact.full,
      fullReasons: impact.fullReasons,
      mapSha: impact.mapSha ?? null,
      changedFiles: impact.changedFiles ?? [],
      ignored: impact.ignored,
      neutral: impact.neutral,
      screens: Object.fromEntries(impact.screens),
      skipped,
    },
  }
}
