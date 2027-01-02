import type { Admission } from './source-xp-admission.mjs'
import type { ExperienceRow } from './source-xp-cache14.mjs'

interface LegacyPlan {
  beforeSha256: string
  remove: {
    rowKey: string
    line: number
    expected: ExperienceRow
    rawLineSha256: string
  }[]
}

interface Retirement {
  file: string
  jsonKey: string
  index: number
  sourceRowKey: string
  beforeFileSha256: string
  memberSha256: string
  expectedRow: unknown
  requiredAdmittedRows?: string[] | undefined
}

interface MigrationProposal {
  cohortSha256: string
  legacyPlan: LegacyPlan
  jsonRetirements: Retirement[]
}

interface ProfileChange {
  sourceId: number
  nativeId: string
  expected: unknown
  value: unknown
  sourceProofSha256: string
}

interface ProfileRegistry {
  creatures: Record<string, unknown>
}

export function migrateLegacyCasting(plan: LegacyPlan, bytes: Buffer): Buffer

export function migrateJsonMembers(
  bytes: Buffer,
  retirements: Retirement[],
): Buffer

export function reconcileProfiles(
  original: ProfileRegistry,
  reviewed: ProfileChange[],
): ProfileRegistry

export function selectMigrationScope(
  proposal: MigrationProposal,
  policy: Admission,
): MigrationProposal

interface RetirementRequest {
  file: string
  jsonKey: string
  index: number
  expectedRow: unknown
  fileBytes: Buffer
  sourceRowKey: string
  ownershipProof: {
    structuralOwnershipVerified: boolean
    nativeSourceRowKey: string
  }
}

interface ActorPatch {
  beforeSha256: string
  jsonKey: string
  replaceMembers: Record<string, { expected: unknown; value: unknown }>
  proofSha256: string
  sourceId: number
  nativeId: string
}

interface FileMigration {
  legacyFile: string
  legacyPlan: LegacyPlan
  jsonRetirements?: Retirement[]
  actorPatches?: (ActorPatch & { file: string })[]
  profiles?: ProfileChange[]
  profileFile?: string
  expectedPlanSha256: string
  planPayload: unknown
  nativeValidated?: boolean
  privateFixture?: boolean
}

export function planLegacyCastingMigration(
  policy: Admission,
  bytes: Buffer,
): LegacyPlan & { existingOwnersUnchanged: string[] }

export function exactJsonRetirement(
  request: RetirementRequest,
): Retirement & { ownershipProofSha256: string }

export function applyGuardedActorPatch(bytes: Buffer, patch: ActorPatch): Buffer

export function applyMigrationToFiles(
  files: ReadonlyMap<string, Buffer>,
  plan: FileMigration,
): Map<string, Buffer>
