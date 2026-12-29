import { execFileSync } from 'node:child_process'
import {
  existsSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'
import { sameErasedModule } from './check-erased-module.mts'
import { recordEraTestBindings } from './mechanical-era-bindings.mts'
import { planMechanicalImports } from './mechanical-import-plan.mts'
import { sameNodeTestOutcomes } from './mechanical-node-outcomes.mts'

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url))
const BASELINES = [
  'eslint-suppressions.json',
  'writing-rule-baseline.json',
  'code-structure-baseline.json',
  'readability-baseline.json',
  'hard-coded-value-baseline.json',
  'browser-signal-baseline.json',
]
const HANDWRITTEN = 'tests/quality/handwritten-javascript-baseline.json'
const INVENTORY = 'docs/typescript-migration/inventory-current.json'
const HISTORICAL = 'docs/typescript-migration/inventory-baseline.csv'
const PLAYER_JOURNEYS = 'docs/typescript-migration/player-journeys.json'
const SCOPED_TESTS = z.object({ active_test: z.array(z.string()) })
const QUALITY_CONTROL = z.object({
  source: z.string(),
  target: z.string(),
  diagnostics: z.array(z.string()),
  candidate: z.string().optional(),
})
const BASELINE_REPORT = z.object({
  testResults: z.array(
    z.object({
      status: z.string(),
      name: z.string(),
      assertionResults: z.array(z.object({ status: z.string() })),
    }),
  ),
})

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
}

function activeTests(): Set<string> {
  const serialized = execFileSync(
    process.execPath,
    ['tests/quality/scope-reconcile.mjs', '--javascript-scope'],
    { cwd: REPOSITORY, encoding: 'utf8' },
  )
  const scope: unknown = JSON.parse(serialized)
  const { active_test } = SCOPED_TESTS.parse(scope)

  return new Set(active_test)
}

function baselinePassed(
  entries: z.infer<typeof BASELINE_REPORT>['testResults'],
  source: string,
): boolean {
  const path = resolve(REPOSITORY, source)
  const result = entries.find(({ name }) => name === path)
  if (result?.status !== 'passed' || result.assertionResults.length === 0) {
    return false
  }

  return result.assertionResults.every(({ status }) => status === 'passed')
}

function matchesTapReplay(
  report: string,
  source: string,
  target: string,
): boolean {
  const baselinePath = resolve(report, source + '.tap')
  const candidatePath = resolve(report, target + '.tap')
  if (!existsSync(baselinePath) || !existsSync(candidatePath)) {
    return false
  }

  const baseline = readFileSync(baselinePath, 'utf8')
  const candidate = readFileSync(candidatePath, 'utf8')

  return sameNodeTestOutcomes(baseline, candidate)
}

function changes(
  plan: string,
  report: string,
): Map<string, { target: string; text: string | undefined }> {
  const selected = new Map<
    string,
    { target: string; text: string | undefined }
  >()
  const existing = activeTests()
  const pageScripts = z
    .record(z.string(), z.number())
    .parse(readJson('tests/quality/page-script-baseline.json'))
  const nodeReports = statSync(report).isDirectory()
  const vitestResults = nodeReports
    ? []
    : BASELINE_REPORT.parse(readJson(report)).testResults
  const lines = readFileSync(plan, 'utf8').trim().split('\n')
  for (const line of lines) {
    const decoded: unknown = JSON.parse(line)
    const { source, target, diagnostics, candidate } =
      QUALITY_CONTROL.parse(decoded)
    const eligible = existing.has(source) && diagnostics.length === 0
    const movesOnlyExtension =
      source.endsWith('.test.mjs') &&
      target === source.replace(/\.mjs$/u, '.mts')
    const dependsOnJavaScriptRule = Boolean(pageScripts[source])
    const safeMove = movesOnlyExtension && !dependsOnJavaScriptRule
    if (!eligible || !safeMove) {
      continue
    }

    const passed = nodeReports
      ? matchesTapReplay(report, source, target)
      : baselinePassed(vitestResults, source)
    if (passed) {
      selected.set(source, { target, text: candidate })
    }
  }

  return selected
}

function renameKey(
  entryKey: string,
  selected: ReadonlyMap<string, string>,
): string {
  const separator = entryKey.indexOf(' ')
  const source = separator < 0 ? entryKey : entryKey.slice(0, separator)
  const target = selected.get(source)
  if (target === undefined) {
    return entryKey
  }

  const suffix = entryKey.slice(source.length)

  return target + suffix
}

function transferJourneyReferences(
  selected: ReadonlyMap<string, string>,
): void {
  const before = readFileSync(PLAYER_JOURNEYS, 'utf8')
  let after = before

  for (const [source, target] of selected) {
    after = after.replaceAll(JSON.stringify(source), JSON.stringify(target))
  }

  if (before !== after) {
    writeFileSync(PLAYER_JOURNEYS, after)
  }
}

function transferMetadata(selected: ReadonlyMap<string, string>): void {
  for (const name of BASELINES) {
    const path = 'tests/quality/' + name
    const before = z.record(z.string(), z.unknown()).parse(readJson(path))
    const entries = Object.entries(before)
    const after = Object.fromEntries(
      entries.map(([entryKey, value]) => [
        renameKey(entryKey, selected),
        value,
      ]),
    )
    if (Object.keys(after).length !== Object.keys(before).length) {
      throw new Error(
        'A destination already has an independent baseline in ' + path,
      )
    }

    if (JSON.stringify(before) !== JSON.stringify(after)) {
      writeJson(path, after)
    }
  }

  const inventory = z.record(z.string(), z.unknown()).parse(readJson(INVENTORY))
  const historical = new Set(
    readFileSync(HISTORICAL, 'utf8')
      .split('\n')
      .map((line) => line.split(',')[0]),
  )
  for (const [source, target] of selected) {
    const record = inventory[source]
    const previous = z.object({ owner: z.string() }).safeParse(record)
    const owner = previous.success ? previous.data.owner : 'quality'
    inventory[target] = {
      role: 'active_test',
      owner,
      evidence:
        'Découverte et parité des tests exécutés dans le lot TypeScript.',
      javascriptPredecessor: source,
    }
    if (historical.has(source)) {
      inventory[source] = {
        role: 'removed',
        owner: 'quality',
        evidence: 'Suite migrée vers ' + target + ' avec les mêmes cas.',
      }
    } else {
      delete inventory[source]
    }
  }

  writeJson(INVENTORY, inventory)
  const handwritten = z
    .record(z.string(), z.number())
    .parse(readJson(HANDWRITTEN))
  for (const source of selected.keys()) {
    const folder = dirname(source)
    const amount = handwritten[folder]
    if (amount === undefined || amount < 1) {
      throw new Error(
        'The previous test is missing from the count for ' + folder,
      )
    }

    if (amount === 1) {
      delete handwritten[folder]
    } else {
      handwritten[folder] = amount - 1
    }
  }

  writeJson(HANDWRITTEN, handwritten)
  transferJourneyReferences(selected)
}

function moveTests(
  selected: ReadonlyMap<string, { target: string; text: string | undefined }>,
): Map<string, string> {
  const moved = new Map<string, string>()
  for (const [source, { target, text }] of selected) {
    const original = readFileSync(source, 'utf8')
    if (existsSync(target) || !sameErasedModule(original, text ?? original)) {
      throw new Error(
        'Cannot prepare an unchanged TypeScript candidate for ' + source,
      )
    }
  }

  const destinations = new Map<string, string>()
  const proposals = new Map<string, string>()
  for (const [source, { target, text }] of selected) {
    destinations.set(source, target)
    if (text !== undefined) {
      proposals.set(source, text)
    }
  }

  const { updates, blocked } = planMechanicalImports(destinations, proposals)
  for (const [source, { target, text }] of selected) {
    if (blocked.has(source)) {
      process.stderr.write(
        'Conservé pour un import historique ' + source + '\n',
      )
      continue
    }

    renameSync(source, target)
    if (text !== undefined) {
      writeFileSync(target, text)
    }

    moved.set(source, target)
    process.stdout.write(source + ' -> ' + target + '\n')
  }

  for (const [target, text] of updates) {
    writeFileSync(target, text)
  }

  return moved
}

const [, , plan, report] = process.argv
if (!plan || !report) {
  throw new Error(
    'Usage: prepare-mechanical-tests.mts PLAN.ndjson BASELINE.json|TAP_DIRECTORY',
  )
}

const selected = changes(plan, report)
if (selected.size > 0) {
  const moved = moveTests(selected)
  transferMetadata(moved)
  if (statSync(report).isDirectory()) {
    recordEraTestBindings(moved)
  }
}
