import type { SpriteBounds } from './battle-sprite-bounds.mjs'
import type { BattleBox, BattlePoint, BattleState } from './battle-state.mjs'
import type { FittedLayout } from './mobile-layout.mjs'

export interface TrackedUnit extends BattlePoint {
  readonly stackId?: number
}

export type OcclusionBounds = BattleBox &
  Pick<SpriteBounds, 'stackId'> &
  Partial<Pick<SpriteBounds, 'renderX' | 'renderY'>>

export type InactiveFloor = BattleState &
  (
    | { readonly canAct: false }
    | { readonly autoCombat: true }
    | { readonly battleCamera: { readonly active: true } }
  )

export type FloorArguments =
  | [
      context: CanvasRenderingContext2D,
      state: BattleState,
      layout: FittedLayout,
      bounds?: readonly SpriteBounds[] | null | undefined,
    ]
  | [
      context: Partial<CanvasRenderingContext2D>,
      state: InactiveFloor,
      layout: Partial<FittedLayout>,
      bounds: readonly BattleBox[],
    ]
  | [
      context: Partial<CanvasRenderingContext2D>,
      state: BattleState,
      layout: Partial<FittedLayout>,
      bounds: readonly [] | null,
    ]
