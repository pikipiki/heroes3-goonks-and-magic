export interface BattlePoint {
  readonly x: number
  readonly y: number
}

export interface BattleCell extends BattlePoint {
  readonly hex: number
  readonly reachable?: unknown
  readonly spellTarget?: unknown
  readonly actionLabel?: string | null
  readonly siegeTarget?: unknown
  readonly siegeWall?: unknown
  readonly wallPart?: number
  readonly wallState?: number
  readonly kind?: number
}

export interface BattleUnit extends BattlePoint {
  readonly id?: number
  readonly stackId?: number
  readonly enemy?: unknown
  readonly occupied?: readonly number[] | null
  readonly name?: string | null
  readonly count?: number | null
  readonly health?: number | null
  readonly currentHealth?: number | null
  readonly maximumHealth?: number | null
  readonly canShootAt?: unknown
  readonly canMeleeAt?: unknown
}

export interface ActiveBattleUnit {
  readonly id?: number
  readonly key?: string | null
  readonly controlled?: boolean | null
  readonly canHealOrBuff?: unknown
  readonly abilities?: readonly string[] | null
}

export interface BattlePhaseState {
  readonly mode?: string
  readonly round?: number | null
  readonly canAct?: unknown
  readonly manualControl?: unknown
  readonly autoCombat?: unknown
  readonly canAutoCombat?: unknown
  readonly canQueueAutoCombat?: unknown
  readonly tacticsMode?: unknown
  readonly canEndTactics?: unknown
  readonly canUseMagic?: unknown
  readonly canRetreat?: unknown
  readonly spellTargeting?: unknown
}

export interface BattleState extends BattlePhaseState {
  readonly battleCells?: readonly BattleCell[] | null
  readonly battleUnits?: readonly BattleUnit[] | null
  readonly activeStack?: number
  readonly activeUnit?: ActiveBattleUnit | null
  readonly selectedSpell?: string | null
  readonly creatureCanCast?: unknown
  readonly creatureSpellName?: string | null
  readonly creatureSpellTargeting?: unknown
  readonly focus?: BattlePoint | null
  readonly battleCamera?: { readonly active?: unknown } | null
}

export type NativeCommand = (action: number, value: number) => void
