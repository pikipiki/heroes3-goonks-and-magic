import type { BattlePoint } from './battle-state.mjs'
import type { FieldPicker } from './battle-wide-shown.types.mjs'

let shownPicker: FieldPicker | undefined

export function markWideField(picker: FieldPicker | undefined): void {
  shownPicker = picker
}

export function isWideFieldShown(): boolean {
  return shownPicker !== undefined
}

export function wideFieldPoint(point: BattlePoint): BattlePoint | undefined {
  return shownPicker?.(point)
}
