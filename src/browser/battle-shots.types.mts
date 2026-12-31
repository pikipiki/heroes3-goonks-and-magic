import type { PreparedAction } from './battle-action-paint.mjs'
import type { BattleAim } from './battle-aim.types.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'

export interface BattleShot extends BattlePoint {
  readonly width: number
  readonly facing: number
  readonly pitch: number
}

export interface ShotScene {
  readonly state: BattleState
  readonly duel: BattleAim | undefined
  readonly action: PreparedAction | null | undefined
  readonly isSiege: boolean
  readonly turn: number
  readonly placeOf: (stack: number | undefined) => BattlePoint | undefined
}
