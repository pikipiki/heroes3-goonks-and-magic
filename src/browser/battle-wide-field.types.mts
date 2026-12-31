import type { BattleMarksView } from './battle-marks.mjs'

export interface WideField {
  readonly leave: () => void
  readonly paint: (
    brush: CanvasRenderingContext2D,
    view: BattleMarksView,
  ) => boolean
}
