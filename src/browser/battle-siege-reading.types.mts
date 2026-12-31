import type { BattleState } from './battle-state.mjs'
import type { SiegeReading } from './relief/contracts/siege.types.mjs'

export interface SiegeReader {
  readonly forget: () => void
  readonly read: (state: BattleState) => SiegeReading | undefined
}
