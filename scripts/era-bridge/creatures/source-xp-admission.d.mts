import type { LedgerInputs } from './source-xp-ledger.mjs'

export const OVERLAPS: number[]
export const CONTRACT: string
declare const ADMISSION_TAG: 'eraSourceXpAdmission:v1:'
export { ADMISSION_TAG as TAG }
export const EXISTING: string[]
export const EXTRA_SPECS: number[][]

interface AdmissionRow {
  sourceId: number
  code: string
  spell: number
  nativeId: string
  sourceLine: number
  sourceOrdinal: number
  cacheSlot: number
  chances: number[]
  executionOwner: string
}

export interface Admission {
  schemaVersion: number
  contract: string
  archiveSha256: string
  executableSha256: string
  pluginSha256: string
  cohortSha256: string
  enabled: boolean
  mode: string
  nativeValidated: boolean
  rows: AdmissionRow[]
  admittedRows: string[]
  validation: unknown
}

interface ActorProof {
  sourceId: number
  nativeValidated: boolean
  proofSha256: string
}

interface AdmissionEvidence {
  contracts: {
    passed: boolean
    nativeValidated: boolean
    cohortSha256: string
    rows: { key: string; passed: boolean; evidenceSha256: string }[]
  }
  migration: {
    passed: boolean
    cohortSha256: string
    existingOwnersPreserved: boolean
    nativeAndGoonkBytesPreserved: boolean
    innatesPreservedExceptVerified241Proxy: boolean
  }
  wholeActors: ActorProof[]
  innateOwnership: ActorProof[]
}

interface AdmissionInputs extends LedgerInputs {
  cacheProof: {
    cacheBindingVerified: boolean
    sourceArchiveSha256: string
    actors: { sourceId: number; zeroBasedLevel: number }[]
  }
}

export function rowKey(
  entry: Pick<AdmissionRow, 'sourceId' | 'code' | 'spell'>,
): string

export function digest(value: unknown): string

export function compileAdmission43(inputs: AdmissionInputs): Admission

export function validateAdmission43(
  value: Admission,
  canonical: Admission,
): Admission

export function admitPrivate43(canonical: Admission, keys: string[]): Admission

export function admitValidated43(
  canonical: Admission,
  evidence: AdmissionEvidence,
): Admission

export function generateRows43(policy: Admission): string
