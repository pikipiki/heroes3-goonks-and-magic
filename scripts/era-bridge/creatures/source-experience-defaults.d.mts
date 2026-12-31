import type { ExperienceCompileResult, ExperienceRow } from './crexpbon.mjs'

type Definition = ExperienceCompileResult['nativePreview']
interface DefaultsOptions {
  readonly contract: string
  readonly freshDefinition: boolean
  readonly nativeDefaultCarrier: string
  readonly healthRoundingContract?: string | undefined
  readonly sourceLevelZeroBased: number
  readonly creatureId: number
  readonly installedRows: readonly ExperienceRow[]
  readonly nativeExperienceProfile: boolean
}

interface DefaultRow {
  readonly sourceCreature: number
  readonly code: string
}

interface FreshDefaults {
  readonly sourceTier: number
  readonly nativePreview: Definition
  readonly sourceDefaultRows: readonly DefaultRow[]
  readonly sourceDefaultsReplacedByOwn: readonly DefaultRow[]
}

interface ResolvedDefaults extends FreshDefaults {
  readonly ok: true
  readonly definition: Definition
  readonly runtimeObligations: readonly []
}

interface PendingDefaults extends FreshDefaults {
  readonly ok: false
  readonly definition: null
  readonly runtimeObligations: readonly [{ readonly code: string }]
}

export const SOURCE_EXPERIENCE_DEFAULTS_CONTRACT: 'source-default-experience-new-creature-v1'

export function compileFreshSourceExperienceDefaults(
  rows: readonly ExperienceRow[],
  options: DefaultsOptions & { readonly healthRoundingContract: string },
): ResolvedDefaults

export function compileFreshSourceExperienceDefaults(
  rows: readonly ExperienceRow[],
  options: DefaultsOptions,
): ResolvedDefaults | PendingDefaults

type HealthRow = Pick<ExperienceRow, 'code' | 'modifier' | 'values'>

export function adaptSourceOwnHealthExperience(
  stackExperience: Definition['stackExperience'],
  sourceOwnRows: readonly HealthRow[],
  healthRoundingContract?: string,
  sourceFallbackHealth?: HealthRow,
): {
  readonly stackExperience: Definition['stackExperience']
  readonly convertedOwnHealth: number
  readonly verifiedDefaultHealth?: number
}
