import { readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { z } from 'zod'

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
const COMMENT_BASELINE = 'docs/typescript-migration/comment-baseline.json'
const HISTORICAL = 'docs/typescript-migration/inventory-baseline.csv'
const PLAYER_JOURNEYS = 'docs/typescript-migration/player-journeys.json'
export const GUARD_PROOF = z.object({
  originalSha256: z.string().regex(/^[\da-f]{64}$/u),
  candidateSha256: z.string().regex(/^[\da-f]{64}$/u),
  tests: z.number().int().positive(),
  assertionTraceSha256: z.string().regex(/^[\da-f]{64}$/u),
})
type GuardProof = z.infer<typeof GUARD_PROOF>

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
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

function transferCommentReferences(
  selected: ReadonlyMap<string, string>,
): void {
  const snapshot = z
    .looseObject({ files: z.record(z.string(), z.unknown()) })
    .parse(readJson(COMMENT_BASELINE))
  const entries = Object.entries(snapshot.files)
  const movedEntries = entries.map(([source, counts]): [string, unknown] => [
    selected.get(source) ?? source,
    counts,
  ])
  const files = Object.fromEntries(movedEntries)
  if (Object.keys(files).length !== Object.keys(snapshot.files).length) {
    throw new Error('A destination already has an independent comment baseline')
  }

  if (JSON.stringify(files) !== JSON.stringify(snapshot.files)) {
    writeJson(COMMENT_BASELINE, { ...snapshot, files })
  }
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

export function transferMechanicalTestMetadata(
  selected: ReadonlyMap<string, string>,
  guardedProofs?: ReadonlyMap<string, GuardProof>,
  role: 'active_test' | 'active_tool' = 'active_test',
): void {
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
    const previous = z
      .object({ owner: z.string(), control: z.string().optional() })
      .safeParse(record)
    const owner = previous.success ? previous.data.owner : 'quality'
    const control = previous.success ? previous.data.control : undefined
    inventory[target] = {
      role,
      control: role === 'active_tool' ? control : undefined,
      owner,
      evidence:
        role === 'active_test'
          ? 'Découverte et parité des tests exécutés dans le lot TypeScript.'
          : 'Rejeu des tests de commande avec les mêmes cas et assertions.',
      javascriptPredecessor: source,
      guardedReplay: guardedProofs?.get(source),
    }
    if (historical.has(source)) {
      inventory[source] = {
        role: 'removed',
        owner: 'quality',
        evidence: 'Fichier migré vers ' + target + ' avec les mêmes cas.',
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
  transferCommentReferences(selected)
}
