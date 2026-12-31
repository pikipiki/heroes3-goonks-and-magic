import type { BattleState } from './battle-state.mjs'
import type { SiegeReading } from './relief/contracts/siege.types.mjs'

export interface SiegeReader {
  readonly forget: () => void
  readonly read: (
    state: BattleState,
    isWide: boolean,
  ) => SiegeReading | undefined
}

export interface SheetPiece {
  readonly index: number
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}
