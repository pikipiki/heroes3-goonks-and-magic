import type { BattleCell, BattleState } from './battle-state.mjs'

export type SiegeBrush = Pick<
  CanvasRenderingContext2D,
  | 'save'
  | 'restore'
  | 'beginPath'
  | 'closePath'
  | 'arc'
  | 'stroke'
  | 'fill'
  | 'fillRect'
  | 'strokeRect'
  | 'lineTo'
  | 'moveTo'
  | 'fillStyle'
  | 'strokeStyle'
  | 'lineWidth'
>

export interface TowerBrush<Atlas> extends SiegeBrush {
  drawImage: (
    atlas: Atlas,
    sourceLeft: number,
    sourceTop: number,
    sourceWidth: number,
    sourceHeight: number,
    targetLeft: number,
    targetTop: number,
    targetWidth: number,
    targetHeight: number,
  ) => void
}

export type SiegeCell = Omit<BattleCell, 'hex'> &
  Partial<Pick<BattleCell, 'hex'>>
export interface CellState<Cell extends SiegeCell> {
  readonly battleCells?: readonly Cell[]
}
export type PickerState<Cell extends SiegeCell> = CellState<Cell> &
  Pick<BattleState, 'activeUnit' | 'spellTargeting' | 'creatureSpellTargeting'>
