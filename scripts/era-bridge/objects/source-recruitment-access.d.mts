import type { ProductionObjectResolvers } from './production-resolvers.mjs'

interface RecruitmentSources {
  sourceRoot: string
  resolver: ProductionObjectResolvers
}

interface RecruitmentManifest {
  objects: string[]
  creatures: string[]
}

interface RecruitmentProvenance {
  schemaVersion: 1
  contract: 'source-recruitment-access-v1'
  nativeValidated: false
  activated: false
  sourcePins: Readonly<Record<string, string>>
  files: readonly { file: string; bytes: number; sha256: string }[]
  modPatch: RecruitmentManifest
}

interface RecruitmentReview {
  files: Map<string, Buffer>
  modPatch: RecruitmentManifest
  provenance: RecruitmentProvenance
}

interface StageOptions {
  projectRoot?: string
  sourceRoot?: string
}

export const RECRUITMENT_ACCESS_SOURCE_PINS: Readonly<Record<string, string>>
export function prepareSourceRecruitmentAccess(
  options: RecruitmentSources,
): RecruitmentReview
export function stageSourceRecruitmentAccess(
  result: RecruitmentReview,
  destination: string,
  options?: StageOptions,
): RecruitmentProvenance
