import type {
  LobbyFaction,
  LobbyPlayer,
} from '../browser/engine/lobby-schema.mjs'
import type { LobbyLocks } from '../browser/lobby-locks.types.mjs'
import type { ScenarioMap } from '../browser/scenario-matching.types.mjs'

export type LobbyProgress =
  | 'applying'
  | 'empty'
  | 'failed'
  | 'loading'
  | 'preparing'
  | 'ready'
  | 'selecting'

export interface ScenarioChoice {
  readonly index: number
  readonly name: string
  readonly title: string
  readonly details: string
  readonly path?: string | undefined
  readonly seats: ScenarioMap
}

export type RuleStatus = 'failed' | 'pending' | 'settled'

export interface LobbyRules {
  readonly values: readonly number[]
  readonly status: RuleStatus
}

export interface LobbyView {
  readonly scenarios: readonly ScenarioChoice[]
  readonly scenario: ScenarioChoice | undefined
  readonly scenarioName: string
  readonly scenarioDetails: string
  readonly scenarioBusy: boolean
  readonly selection: string
  readonly randomMap: boolean
  readonly town: number | undefined
  readonly towns: readonly LobbyFaction[]
  readonly difficulty: number
  readonly players: readonly LobbyPlayer[]
  readonly rules: LobbyRules | null
  readonly generating: boolean
  readonly progress: LobbyProgress
  readonly locks: LobbyLocks
}
