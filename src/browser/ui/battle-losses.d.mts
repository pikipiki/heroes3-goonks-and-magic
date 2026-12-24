import type { BattlePoint, BattleState } from '../battle-state.mjs'

export interface CoveredArea {
  readonly stackId: number | undefined
  readonly kind: string
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

interface LossField {
  readonly project: (point: BattlePoint) => BattlePoint
  readonly scale: number
  readonly dx: number
  readonly dy: number
  readonly w: number
  readonly h: number
}

export declare function paintEnemyLosses(
  ctx: CanvasRenderingContext2D,
  state: BattleState,
  layout: LossField,
  areas?: {
    readonly occlusion?: readonly CoveredArea[]
    readonly counters?: readonly CoveredArea[]
  },
): unknown
