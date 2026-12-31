import type { StateSource } from './engine/state-store.types.mjs'
import type { BattleTroop } from './relief/contracts/battle.types.mjs'
import type { BattlePointChoice } from './battle-point-choice.mjs'
import type {
  BattleCell,
  BattlePoint,
  BattleState,
  BattleUnit,
} from './battle-state.mjs'

export interface AttackSide {
  readonly targetHex: number
  readonly cells: readonly BattleCell[]
  readonly place: BattlePoint
  readonly hover: BattlePoint
}

export interface AttackDirection {
  readonly row: number
  readonly column: number
  readonly hover: BattlePoint
}

export interface HexReach {
  readonly cells: ReadonlyMap<number, BattleCell>
  readonly tail: number
}

export interface BattleAim {
  readonly kind: 'strike' | 'shot'
  readonly actor: BattleUnit
  readonly target: BattleUnit
  readonly targetHex: number
  readonly sides: readonly AttackSide[]
  readonly rank: number
}

export interface BattleAimTool {
  readonly source: StateSource<BattleAim | undefined>
  readonly follow: (
    state: BattleState,
    selected: BattlePoint | null | undefined,
  ) => BattleAim | undefined
  readonly rest: () => void
  readonly isShown: () => boolean
  readonly isAimedAt: (point: BattlePoint) => boolean
  readonly keepAimed: (point: BattlePoint) => BattlePoint
  readonly choose: (
    state: BattleState,
    point: BattlePoint,
    isDirect?: boolean,
  ) => BattlePointChoice | undefined
  readonly lead: (point: BattlePoint) => void
  readonly step: (distance: number) => void
  readonly prepareStrike: () => number | undefined
}

export type BattleAimServices = Pick<BattleAimTool, 'source' | 'step'>

export interface AimPanelMount {
  readonly follow: (scene: HTMLElement, isWide: boolean) => void
  readonly close: () => void
}

export interface AimedTroops {
  readonly troops: readonly BattleTroop[]
  readonly kept: readonly string[]
}

export interface CellPaint {
  readonly fill: string
  readonly edge: string
  readonly outline: string
}

export interface ShownDuel {
  readonly isShown: boolean
  readonly state: BattleState | undefined
  readonly point: BattlePoint | null | undefined
}

export interface AimStore {
  readonly source: StateSource<BattleAim | undefined>
  readonly pointAtSide: () => number | undefined
  readonly receive: (next: BattleAim | undefined) => void
  readonly chooseRank: (rank: number) => void
}
