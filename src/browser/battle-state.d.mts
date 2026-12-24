export interface BattlePoint {
  readonly x: number
  readonly y: number
}

export interface BattleCell extends BattlePoint {
  readonly hex: number
  readonly kind?: number
  readonly reachable?: boolean
  readonly spellTarget?: boolean
  readonly actionLabel?: string
  readonly siegeTarget?: boolean
  readonly siegeWall?: boolean
  readonly wallPart?: number
  readonly wallState?: number
}

export interface BattleBox extends BattlePoint {
  readonly w: number
  readonly h: number
}

export interface BattleUnit extends BattlePoint {
  readonly id?: number
  readonly stackId?: number
  readonly enemy?: boolean
  readonly occupied?: readonly number[]
  readonly name?: string
  readonly count?: number
  readonly health?: number
  readonly currentHealth?: number
  readonly maximumHealth?: number
  readonly canShootAt?: boolean
  readonly canMeleeAt?: boolean
  readonly attackLosses?: {
    readonly actor: number
    readonly min: number
    readonly max: number
  }
  readonly spellEstimate?: {
    readonly spellId: number
    readonly unitsDelta: number
    readonly hpDelta: number
  }
  readonly countBounds?: BattleBox
}

export interface BattleTarget extends BattleUnit {
  readonly cells?: readonly BattlePoint[]
}

export interface BattleCamera {
  readonly sequence?: number
  readonly active?: boolean
  readonly kind?: string
  readonly label?: string
  readonly actor?: BattleTarget | null
  readonly targets?: readonly BattleTarget[]
  readonly destination?: BattlePoint
  readonly path?: readonly BattlePoint[]
  readonly previewPath?: readonly BattlePoint[]
}

export interface ActiveBattleUnit {
  readonly id?: number
  readonly name?: string
  readonly key?: string
  readonly controlled?: boolean
  readonly canHealOrBuff?: boolean
  readonly abilities?: readonly string[]
}

export interface BattlePhaseState {
  readonly mode?: string
  readonly round?: number
  readonly canAct?: boolean
  readonly manualControl?: boolean
  readonly autoCombat?: boolean
  readonly canAutoCombat?: boolean
  readonly canQueueAutoCombat?: boolean
  readonly tacticsMode?: boolean
  readonly canEndTactics?: boolean
  readonly canUseMagic?: boolean
  readonly canRetreat?: boolean
  readonly spellTargeting?: boolean
}

export interface BattleState extends BattlePhaseState {
  readonly battleCells?: readonly BattleCell[]
  readonly battleUnits?: readonly BattleUnit[]
  readonly activeStack?: number
  readonly activeUnit?: ActiveBattleUnit
  readonly selectedSpell?: string
  readonly selectedSpellId?: number
  readonly animating?: boolean
  readonly creatureCanCast?: boolean
  readonly creatureSpellName?: string
  readonly creatureSpellTargeting?: boolean
  readonly focus?: BattlePoint
  readonly battleCamera?: BattleCamera
}

export type NativeCommand = (action: number, value: number) => void
