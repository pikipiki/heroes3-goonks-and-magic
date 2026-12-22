export interface CombatBonus {
  readonly type: string
  readonly val?: unknown
  readonly subtype?: unknown
  readonly addInfo?: unknown
  readonly effectRange?: string | null
  readonly valueType?: string | null
  readonly limiters?: unknown
  readonly propagator?: unknown
}

export interface CreatureCombatProfile {
  readonly abilities: readonly CombatBonus[]
}

export interface DamageSpell {
  readonly power: number
  readonly base: readonly number[]
}

export interface CombatRules {
  readonly attackPointDamageFactor: number
  readonly attackPointDamageFactorCap: number
  readonly defensePointDamageFactor: number
  readonly defensePointDamageFactorCap: number
  readonly goodMoraleChance: readonly number[]
  readonly badMoraleChance: readonly number[]
  readonly moraleDiceSize: number
}

export declare const combatRules: CombatRules
export declare const damageSpells: Readonly<Record<string, DamageSpell>>
export declare const creatureCombatProfiles: Readonly<
  Record<string, CreatureCombatProfile>
>
