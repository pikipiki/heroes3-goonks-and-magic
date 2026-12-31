import type { SpriteBounds } from './battle-sprite-bounds.mjs'
import type { BattlePoint, BattleUnit } from './battle-state.mjs'

export interface Pose {
  readonly bounds: SpriteBounds
  readonly from: BattlePoint
  readonly target: BattlePoint
  readonly time: number
  readonly duration: number
}

export interface PlacedSprite {
  readonly bounds: SpriteBounds
  readonly place: BattlePoint
  readonly index: number
  readonly unit: BattleUnit | undefined
}

export interface Sprite extends PlacedSprite {
  readonly point: BattlePoint
}
