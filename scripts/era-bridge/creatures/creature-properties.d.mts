interface CreaturePropertyEntry {
  source: string
  line: number
  key: string
  rawValue: string
}

interface CreaturePropertyDiagnostic {
  source: string
  line: number
  key?: string
  code: string
  message: string
}

interface CreatureRuntimePolicy {
  kind: string
  keys: string[]
  parameters: Record<string, unknown> & {
    readonly residualBits?: readonly number[]
  }
  reason: string
  evidence: Record<string, unknown>
  bound: boolean
  binding?: unknown
}

interface CreatureRuntimeBinding {
  implementation: string
  evidence: readonly unknown[]
  validate: (policy: CreatureRuntimePolicy) => unknown
}

type SourceResolver = (sourceId: number) => string | undefined

interface CreatureCompilationOptions {
  source?: string
  sourceCreatureId?: number
  freshDefinition?: boolean
  analyseOnly?: boolean
  sourceBinaryParity?: boolean
  deathBlowCRT?: unknown
  nativeExperienceProfile?: boolean
  nativeActiveCasterContract?: string
  nativeBiologyContract?: string
  nativeConfluxContract?: string
  nativeConstructContract?: string
  nativeDemonologyContract?: string
  nativeDungeonContract?: string
  nativeFaerieDragonlingContract?: string
  nativeFortressContract?: string
  nativeNeutralDependenciesContract?: string
  nativePositiveMoraleContract?: string
  nativePrimalFaerieContract?: string
  nativeRandomExclusionContract?: string
  nativeRustDragonlingContract?: string
  nativeSulfideContract?: string
  resolveArtifact?: SourceResolver
  resolveCreature?: SourceResolver | undefined
  resolveSpell?: SourceResolver
  resolveTown?: SourceResolver
  runtimeBindings?: Readonly<Record<string, CreatureRuntimeBinding>>
}

interface CreaturePropertyAbility {
  type: string
  val?: unknown
  stacking?: unknown
}

interface CreatureCompilation {
  definition: {
    abilities: Record<string, CreaturePropertyAbility>
    special?: boolean
    level?: number
    doubleWide?: boolean
    graphics?: {
      readonly missile?: { readonly ray?: unknown }
    }
  }
  policies: CreatureRuntimePolicy[]
  mappings: unknown[]
  ready: boolean
  provenance: typeof provenance
}

interface CreatureStack {
  count: number
  creature: number
}

interface CreatureResources {
  ResGen_Type?: number
  ResGen_Amount?: number
  ResGen_Tax?: number
}

export const inventory: { readonly sourceBinaryParity: string }
export const provenance: Readonly<{
  tumRevision: unknown
  sourceRevision: unknown
  sourceBinaryParity: 'unverified'
}>

export class CreaturePropertyError extends Error {
  constructor(diagnostics: CreaturePropertyDiagnostic[])
  readonly diagnostics: CreaturePropertyDiagnostic[]
}

export function parseCreatureProperties(
  text: string,
  options?: { source?: string },
): CreaturePropertyEntry[]
export function compileCreatureProperties(
  text: string,
  options?: CreatureCompilationOptions,
): CreatureCompilation
export function dailyCreatureResources(
  armies: Iterable<Iterable<CreatureStack>>,
  properties: Readonly<Record<number, CreatureResources>>,
): number[]
