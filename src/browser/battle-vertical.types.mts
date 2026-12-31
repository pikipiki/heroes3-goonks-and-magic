import type { PreparedAction } from './battle-action-paint.mjs'
import type { BattleReliefFrame } from './battle-relief.types.mjs'
import type { SpriteBounds } from './battle-sprite-bounds.mjs'
import type { BattlePoint, BattleState, BattleUnit } from './battle-state.mjs'
import type {
  UnitArea,
  UnitMarker,
  VerticalProjection,
} from './battle-vertical-geometry.mjs'
import type { PlacedSprite, Sprite } from './battle-vertical-sprites.types.mjs'
import type { BattlePlanes } from './engine/engine-pictures.mjs'
import type { BattlePlacement } from './relief/contracts/battle.types.mjs'

export interface VerticalBattle extends BattleState {
  readonly animating?: boolean
}

export interface VerticalGeometry extends VerticalProjection {
  readonly units: readonly UnitArea[]
  readonly markers: readonly UnitMarker[]
  readonly pick: (point: BattlePoint) => BattleUnit | undefined
}

export interface FieldPictures {
  readonly planes: BattlePlanes | null | undefined
  readonly atlas: CanvasImageSource | null | undefined
  readonly cells: ReadonlyMap<number, number> | null | undefined
  readonly bounds: readonly SpriteBounds[] | null | undefined
}

export interface FieldView {
  readonly state: VerticalBattle
  readonly selected: BattlePoint | null | undefined
  readonly pictures: FieldPictures
  readonly tracking: PreparedAction | null | undefined
  readonly isWide: boolean
  readonly isClose: boolean
}

export interface PlacedField {
  readonly placed: readonly PlacedSprite[]
  readonly frame: BattleReliefFrame
}

export interface ReliefField {
  readonly placed: readonly PlacedSprite[]
  readonly placement: BattlePlacement
}

export interface PaintedField {
  readonly geometry: VerticalProjection
  readonly sprites: readonly Sprite[]
  readonly units: readonly UnitArea[]
  readonly isMoving: boolean
}
