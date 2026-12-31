import type { ScreenPoint } from './relief.types.mjs'

export interface CastSpell {
  readonly name: string
  readonly centre: ScreenPoint | undefined
  readonly places: readonly ScreenPoint[]
}

export interface BattleStrike {
  readonly start: ScreenPoint | undefined
  readonly places: readonly ScreenPoint[]
}
