export interface ExperienceRow {
  readonly creature: number
  readonly code: string
  readonly modifier: string
  readonly values: readonly number[]
  readonly comment?: string
  readonly source?: string
  readonly line?: number
}

type RankValues = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
]

interface ParsedExperienceRow extends ExperienceRow {
  creature: number
  code: string
  modifier: string
  comment: string
  source: string
  line: number
  values: RankValues
}

interface ExperienceDiagnostic {
  readonly code: string
  readonly source?: string
  readonly line?: number
  readonly message?: string
  readonly legacyCode?: string
  readonly modifier?: string
  readonly kind?: string
  readonly id?: number
  readonly [field: string]: unknown
}

interface ExperienceDefaults {
  readonly matched: true
  readonly rows: number
  readonly mode: 'existing-native-globals-retained-without-duplication'
}

type ResolveExperienceId = (id: number) => string | null | undefined

export interface ExperienceCompileOptions {
  readonly creatureId: number
  readonly installedRows?: readonly ExperienceRow[]
  readonly rankZero?: 'require-explicit' | 'intrinsic'
  readonly resolveSpell?: ResolveExperienceId
  readonly resolveCreature?: ResolveExperienceId
  readonly nativeExperienceProfile?: boolean
  readonly dispelProtection?: string
  readonly negativeSpellLevels?: string
  readonly experienceAfterAttack?: string
  readonly experienceStatusSelectors?: string
  readonly experienceFortress?: string
  readonly experienceDungeon?: string
  readonly experienceConflux?: string
  readonly experienceNeutralDependencies?: string | undefined
  readonly experienceSulfide?: string
  readonly experienceBeforeAttack?: string
  readonly experienceDefenseReduction?: string
  readonly experienceCrystal?: string | null
  readonly experienceWerewolf?: string
  readonly experienceGolem?: string
  readonly experienceSpring?: string
  readonly experienceDemonology?: string
  readonly experiencePrimalFaerie?: string
  readonly experienceStronghold?: string | undefined
  readonly deathBlowCRT?: unknown
  readonly throwOnError?: boolean
}

type SpellTiming = (2 | 3) & { readonly contract?: never }
interface SourceMetadata {
  readonly contract: string
  readonly sourceCreatureId: number
}

interface ExperienceBonus {
  readonly type: string
  readonly subtype?: string
  readonly val?: number
  readonly valueType?: string
  readonly addInfo?: SpellTiming | SourceMetadata
}

interface ExperienceDefinition {
  readonly abilities: Readonly<Record<string, ExperienceBonus>>
  readonly stackExperience: readonly {
    readonly bonus: ExperienceBonus
    readonly values: readonly (number | boolean)[]
  }[]
}

interface ExperienceService {
  readonly values: readonly number[]
  readonly chancePercent?: number
  readonly modifier?: number
}

interface ExperienceRuntimeBinding {
  readonly contract: string
  readonly creatureId?: number
  readonly operation?: string
  readonly spell?: string
  readonly source?: string
  readonly line?: number
  readonly service?: ExperienceService
  readonly [field: string]: unknown
}

interface MappedExperienceRow {
  readonly source?: string
  readonly line?: number
  readonly code: string
  readonly modifier: string
  readonly values: readonly (number | boolean)[]
  readonly mode: string
  readonly rankZero?: number | boolean
  readonly bonus?: ExperienceBonus
  readonly additionalBonuses?: readonly ExperienceBonus[]
  readonly runtimeBinding?: ExperienceRuntimeBinding
  readonly nativeReference?: string
}

interface ExperienceCompilation {
  readonly creatureId: number
  readonly diagnostics: readonly ExperienceDiagnostic[]
  readonly defaults: ExperienceDefaults | null
  readonly nativePreview: ExperienceDefinition
  readonly mapped: readonly MappedExperienceRow[]
  readonly runtimeBindings: readonly ExperienceRuntimeBinding[]
  readonly requirements: Readonly<Record<string, string | undefined>>
}

export type ExperienceCompileResult = ExperienceCompilation &
  (
    | { readonly ok: true; readonly definition: ExperienceDefinition }
    | { readonly ok: false; readonly definition: null }
  )

export class ExperienceCompileError extends Error {
  constructor(diagnostics: readonly ExperienceDiagnostic[])
  readonly diagnostics: readonly ExperienceDiagnostic[]
}

export function parseCreatureExperience(
  text: string,
  options?: { readonly source?: string },
): ParsedExperienceRow[]

export function assertDefaultParity(
  sourceRows: readonly ExperienceRow[],
  installedRows: readonly ExperienceRow[],
): ExperienceDefaults

export function compileCreatureExperience(
  rows: readonly ExperienceRow[],
  options: ExperienceCompileOptions,
): ExperienceCompileResult
