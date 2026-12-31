import type { BattlePoint } from '../battle-state.mjs'

export interface BattleObstacle {
  readonly id: number
  readonly name: string
  readonly isForeground: boolean
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly left: number
  readonly top: number
  readonly cells: readonly BattlePoint[]
}

export interface BattleObstacles {
  readonly field: string
  readonly pieces: readonly BattleObstacle[]
  readonly picture: ImageData
}
