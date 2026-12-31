import type { FortificationPiece } from './battle-siege.mjs'
import type { BattleState } from './battle-state.mjs'
import type { SiegeReading } from './relief/contracts/siege.types.mjs'

export interface SiegeReader {
  readonly forget: () => void
  readonly read: (state: BattleState) => SiegeReading | undefined
}

export interface PlacedPiece extends FortificationPiece {
  readonly x?: number
  readonly y?: number
}

export interface SheetPiece {
  readonly index: number
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}
