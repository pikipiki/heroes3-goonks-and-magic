import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { createVerticalGrid } from './battle-vertical-grid.mjs'
import type { Sprite } from './battle-vertical-sprites.types.mjs'
import type { BattlePlanes } from './engine/engine-pictures.mjs'

export interface ShownSize {
  readonly width: number
  readonly height: number
}

export interface FlatBattle {
  readonly state: BattleState
  readonly selected: BattlePoint | null | undefined
  readonly planes: BattlePlanes
  readonly ground: HTMLCanvasElement
  readonly atlas: CanvasImageSource
  readonly sprites: readonly Sprite[]
  readonly grid: ReturnType<typeof createVerticalGrid>
}
