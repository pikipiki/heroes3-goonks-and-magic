interface SpellWeight {
  readonly spell: number
  readonly weight: number
}

interface PrimalFaerieOptions {
  readonly sourceId?: number
  readonly contract?: string | undefined
  readonly resolveSpell?: (sourceId: number) => string | undefined
}

interface PrimalFaerieReview {
  readonly abilities: Readonly<
    Record<
      string,
      {
        readonly type: string
        readonly subtype?: string
        readonly val?: number
        readonly addInfo?: number
      }
    >
  >
  readonly consumedKeys: readonly string[]
  readonly runtimeServices: {
    readonly spellDamageInversion: Readonly<Record<string, never>>
  }
  readonly featurePolicy: {
    readonly schemaVersion: 1
    readonly creatures: readonly string[]
  }
  readonly source: {
    readonly spellPoolAddress: string
    readonly spellPool: readonly SpellWeight[]
    readonly activePower: string
    readonly mastery: number
    readonly afterDefend: readonly number[]
    readonly absorption: string
    readonly immunities: readonly number[]
    readonly spell3: string
  }
}

export const SOURCE_PRIMAL_FAERIE_CONTRACT: 'source-primal-faerie-v1'
export const SOURCE_FAERIE_POOL: readonly SpellWeight[]
export const SOURCE_DEBUFF_IMMUNITIES: readonly number[]

export function reviewedPrimalFaerie(
  text: string,
  options?: PrimalFaerieOptions,
): PrimalFaerieReview
