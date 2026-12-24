export interface CombatBonus {
  readonly type: string
  readonly val?: number
  readonly subtype?: string | number
  readonly addInfo?: unknown
  readonly effectRange?: string
  readonly valueType?: string
  readonly limiters?: readonly unknown[]
  readonly propagator?: string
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
