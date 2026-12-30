import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'
import { sameErasedModule } from './check-erased-module.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { recordEraTestBindings } from './mechanical-era-bindings.mts'
import {
  GUARD_PROOF,
  transferMechanicalTestMetadata,
} from './mechanical-test-metadata.mts'
import { planMechanicalImports } from './mechanical-import-plan.mts'
import { sameNodeTestOutcomes } from './mechanical-node-outcomes.mts'

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url))
const SCOPED_TESTS = z.object({ active_test: z.array(z.string()) })
const QUALITY_CONTROL = z.object({
  source: z.string(),
  target: z.string(),
  diagnostics: z.array(z.string()),
  candidate: z.string().optional(),
  proof: GUARD_PROOF.optional(),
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
  guardedProofs?: Map<string, z.infer<typeof GUARD_PROOF>>,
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
    const { source, target, diagnostics, candidate, proof } =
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
      if (guardedProofs) {
        const original = readFileSync(source, 'utf8')
        const complete = proof !== undefined && candidate !== undefined
        if (!complete || !matchesGuardProof(original, candidate, proof)) {
          throw new Error(
            'Missing matching guarded replay evidence for ' + source,
          )
        }

        guardedProofs.set(source, proof)
      }

      selected.set(source, { target, text: candidate })
    }
  }

  return selected
}

function matchesGuardProof(
  original: string,
  candidate: string,
  proof: z.infer<typeof GUARD_PROOF>,
): boolean {
  const before = createHash('sha256').update(original).digest('hex')
  const after = createHash('sha256').update(candidate).digest('hex')

  return before === proof.originalSha256 && after === proof.candidateSha256
}

function moveTests(
  selected: ReadonlyMap<string, { target: string; text: string | undefined }>,
  allowGuards: boolean,
): Map<string, string> {
  const moved = new Map<string, string>()
  for (const [source, { target, text }] of selected) {
    const original = readFileSync(source, 'utf8')
    const candidate = text ?? original
    const equivalent = allowGuards
      ? guardedMigrationDifference(original, candidate, target) === undefined
      : sameErasedModule(original, candidate)
    if (existsSync(target) || !equivalent) {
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

const [, , plan, report, mode] = process.argv
const allowGuards = mode === '--guards'
const missingPaths = !plan || !report
const invalidMode = mode !== undefined && !allowGuards
if (missingPaths || invalidMode) {
  throw new Error(
    'Usage: prepare-mechanical-tests.mts PLAN.ndjson BASELINE.json|TAP_DIRECTORY [--guards]',
  )
}

const guardedProofs = allowGuards
  ? new Map<string, z.infer<typeof GUARD_PROOF>>()
  : undefined
if (guardedProofs && statSync(report).isDirectory()) {
  throw new Error('This guarded replay currently requires a Vitest report')
}

const selected = changes(plan, report, guardedProofs)
if (selected.size > 0) {
  const moved = moveTests(selected, allowGuards)
  transferMechanicalTestMetadata(moved, guardedProofs)
  if (statSync(report).isDirectory()) {
    recordEraTestBindings(moved)
  }
}
