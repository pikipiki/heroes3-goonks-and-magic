type EmptyService = Readonly<Record<string, never>>

interface RegenerationService {
  readonly hitPoints: number
  readonly chancePercent: number
}

interface RebirthService {
  readonly chance: number
  readonly fraction: number
  readonly guaranteedFraction: number
}

interface ImposedSpell {
  readonly spell: string
  readonly mastery: number
}

interface DailyResourceService {
  readonly resource: string
  readonly amount: number
  readonly goldPerCreature: number
}

interface RankService {
  readonly values: readonly number[]
}

interface CreatureServices {
  readonly regeneration?: RegenerationService
  readonly sourceRegeneration?: RegenerationService
  readonly rebirth?: RebirthService
  readonly meleeRage?: EmptyService
  readonly petrification?: EmptyService
  readonly blindness?: EmptyService
  readonly allSpellImmunity?: EmptyService
  readonly armySpellCost?: EmptyService
  readonly spellDamageInversion?: EmptyService
  readonly vampireDrain?: EmptyService
  readonly artifactMimic?: { readonly artifact: number }
  readonly angelicArmyMorale?: { readonly supremeArchangel: string }
  readonly imposedSpells?: readonly ImposedSpell[]
  readonly dailyResources?: DailyResourceService
  readonly physicalDeflection?: RankService & { readonly modifier: number }
  readonly experienceRegeneration?: RankService & {
    readonly chancePercent: number
  }
  readonly physicalBlock?: RankService
  readonly sourceSplashRangeOne?: EmptyService
  readonly sourceRangedResistance30?: EmptyService
  readonly sourceRoundTwoDemons?: RankService
  readonly preemptiveRetaliation?: EmptyService
  readonly deathBlowCRT?: EmptyService
  readonly defenseReduction?: { readonly percent: number }
}

interface ArtifactServices {
  readonly dailyConversions?: readonly {
    readonly from: string
    readonly to: string
  }[]
  readonly openingSummons?: readonly {
    readonly creature: string
    readonly encodedPower: number
  }[]
  readonly exchangeCloak?: EmptyService
  readonly massSpells?: {
    readonly spells: readonly string[]
    readonly powerPercent: number
  }
  readonly goldenGoose?: { readonly countBackpack: boolean }
  readonly reflection?: { readonly resistanceBonus: number }
  readonly elementalFreedom?: EmptyService
}

export interface RuntimePolicy {
  readonly schemaVersion: 1
  readonly creatures: Readonly<Record<string, CreatureServices>>
  readonly artifacts?: Readonly<Record<string, ArtifactServices>>
}

interface SourceEntry {
  readonly key: string
  readonly rawValue: string
  readonly source: string
  readonly line: number
}

interface ServiceProvenance<OtherProperty> {
  readonly source: string
  readonly scope: string
  readonly consumed: readonly SourceEntry[]
  readonly otherProperties: readonly OtherProperty[]
  readonly evidence: readonly string[]
  readonly notCovered: readonly string[]
}

interface CompileServiceOptions<Target extends string> {
  readonly source?: string
  readonly target: Target
}

type ServiceResolver = (id: number) => string | null | undefined

type CompiledCreature<
  Target extends string,
  Operation extends keyof CreatureServices,
> = Target extends string
  ? Readonly<Record<Target, Required<Pick<CreatureServices, Operation>>>>
  : never

interface CompiledService<
  Target extends string,
  Operation extends keyof CreatureServices,
  OtherProperty = SourceEntry,
> {
  readonly policy: {
    readonly schemaVersion: 1
    readonly creatures: CompiledCreature<Target, Operation>
  }
  readonly provenance: ServiceProvenance<OtherProperty>
}

export const supportedImposedSpells: readonly string[]

export function validateRuntimePolicy(policy: unknown): RuntimePolicy

export function mergeRuntimePolicies(policies: Iterable<unknown>): RuntimePolicy

export function compileRegenerationService(
  text: string,
  options?: undefined,
): never

export function compileRegenerationService<Target extends string>(
  text: string,
  options: CompileServiceOptions<Target>,
): CompiledService<Target, 'regeneration', Pick<SourceEntry, 'key' | 'line'>>

export function compileRebirthService(text: string, options?: undefined): never

export function compileRebirthService<Target extends string>(
  text: string,
  options: CompileServiceOptions<Target>,
): CompiledService<Target, 'rebirth'>

export function compileImposedSpellsService(
  text: string,
  options?: undefined,
): never

export function compileImposedSpellsService<Target extends string>(
  text: string,
  options: CompileServiceOptions<Target> & {
    readonly resolveSpell?: ServiceResolver
  },
): CompiledService<Target, 'imposedSpells'>

export function compileDailyResourceService(
  text: string,
  options?: undefined,
): never

export function compileDailyResourceService<Target extends string>(
  text: string,
  options: CompileServiceOptions<Target> & {
    readonly resolveResource?: ServiceResolver
  },
): CompiledService<Target, 'dailyResources'>
