interface DragonlingActorContract {
  readonly complete?: boolean
  readonly nativeValidated?: boolean
  readonly active?: boolean
  readonly nativeId?: string
}

interface DragonlingEvolutionOptions {
  readonly contract?: string
  readonly rebornEnabled?: boolean | undefined
  readonly actorContracts?: Readonly<
    Record<number, DragonlingActorContract | undefined>
  >
  readonly allowPrivateNativeReview?: boolean
}

interface EvolutionPair {
  readonly from: string
  readonly to: string
}

interface DragonlingEvolutionPolicy {
  readonly schemaVersion: 1
  readonly rebornEnabled: boolean
  readonly minimumRank: 10
  readonly pairs: readonly EvolutionPair[]
}

export const SOURCE_DRAGONLING_EVOLUTION_CONTRACT: 'source-dragonling-daily-evolution-v1'
export const DRAGONLING_EVOLUTION_PAIRS: readonly [
  readonly [341, 26],
  readonly [342, 82],
  readonly [343, 134],
  readonly [344, 135],
  readonly [345, 132],
]

export function sourceDragonlingEvolutionPolicy(
  options?: DragonlingEvolutionOptions,
): DragonlingEvolutionPolicy
