import type {
  LobbyFaction,
  LobbyPlayer,
  LobbyScenario,
} from '../browser/engine/lobby-schema.mjs'
import type { LobbyLocks } from '../browser/lobby-locks.mjs'

export type LobbyProgress =
  | 'applying'
  | 'empty'
  | 'failed'
  | 'loading'
  | 'preparing'
  | 'ready'
  | 'selecting'

export interface LobbyView {
  readonly scenarios: readonly LobbyScenario[]
  readonly scenario: LobbyScenario | undefined
  readonly scenarioName: string
  readonly scenarioDetails: string
  readonly scenarioBusy: boolean
  readonly selection: string
  readonly randomMap: boolean
  readonly town: number | undefined
  readonly towns: readonly LobbyFaction[]
  readonly difficulty: number
  readonly players: readonly LobbyPlayer[]
  readonly progress: LobbyProgress
  readonly locks: LobbyLocks
}
