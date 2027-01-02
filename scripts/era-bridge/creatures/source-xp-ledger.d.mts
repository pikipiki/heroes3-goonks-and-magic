import type { ExperienceRow } from './source-xp-cache14.mjs'

export const SOURCE_XP_LEDGER_CONTRACT: 'source-ordered-experience-casts-v1'
export const SOURCE_XP_ARCHIVE_SHA: string

export interface LedgerInputs {
  archiveSha256: string
  sourceRows: ExperienceRow[]
  resolveCreature: (sourceId: number) => string | undefined
  resolveSpell: (spellId: number) => string | undefined
}

interface CastSemantics {
  phase: 'before' | 'after'
  phaseOrder: number
  mastery: number
  power: 'literal3' | 'currentActiveCreatureSourceTransform'
  casterKind: number
  currentSide: string
  primaryQuerySide: string
  chance: string
  aliveGate: string
}

interface LedgerRow extends CastSemantics {
  sourceId: number
  nativeId: string
  sourceLine: number
  sourceOrdinal: number
  code: string
  modifier: string
  spell: string
  chances: number[]
  sourceSlot: number | null
  executionOwner: 'candidateLedger' | 'existingSourceService'
}

interface LedgerActor {
  sourceId: number
  nativeId: string
  rows: [LedgerRow, ...LedgerRow[]]
}

export interface ExperienceLedger {
  schemaVersion: number
  contract: string
  enabled: boolean
  complete: boolean
  archiveSha256: string
  actors: [LedgerActor, ...LedgerActor[]]
  requiredProof: string[]
}

interface BoundLedger extends ExperienceLedger {
  cacheBindingContract: string
  sourceExecutableSha256: string
  sourcePluginSha256: string
}

export interface SourceSlot {
  code: string
  modifier: string
  sourceSlot: number
}

interface JsonCopy {
  nativeId: string
  file: string
  jsonKey: string
  stackExperienceIndex: number
  bonus: { type: string; subtype: string }
  values: number[]
}

interface MigrationInputs {
  legacyRows: ExperienceRow[]
  jsonRows?: JsonCopy[]
}

type LedgerProposal =
  | { row: string; action: 'retainExistingSourceOwner' }
  | {
      row: string
      action: 'proposeRemoveLegacyRow'
      legacyLine: number
      expected: ExperienceRow
      apply: false
    }
  | {
      row: string
      action: 'reviewExactJsonCandidate'
      file: string
      jsonKey: string
      stackExperienceIndex: number
      expected: JsonCopy
      sourceProvenanceStillRequired: true
      apply: false
    }

export function sourceXpSemantics(code: string, spellId: number): CastSemantics

export function compileSourceXpLedger(inputs: LedgerInputs): ExperienceLedger

export function validateSourceXpLedger(policy: unknown): true

export function planSourceXpSlots<Entry extends SourceSlot>(
  rows: readonly Entry[],
  phase: CastSemantics['phase'],
): Entry[]

export function proposeSourceXpMigration(
  policy: ExperienceLedger,
  inputs: MigrationInputs,
): {
  enabled: false
  apply: false
  proposals: LedgerProposal[]
  excluded: string[]
}

export function bindSourceXpLedger(policy: ExperienceLedger): BoundLedger

export function validateBoundSourceXpLedger(policy: unknown): true

export function generateSourceXpRowsHeader(policy: BoundLedger): string
