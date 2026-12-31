import type { BattlePoint, BattleUnit } from './battle-state.mjs'

export interface FirstTap {
  readonly point: BattlePoint
  readonly moment: number
}

export type SecondTap = (point: BattlePoint) => BattleUnit | undefined
