import type { BattlePoint } from './battle-state.mjs'

export type FieldPicker = (point: BattlePoint) => BattlePoint | undefined
