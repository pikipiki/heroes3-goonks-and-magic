import type { LobbyState } from './engine/lobby-schema.mjs'
import type { MapRequestFailure } from './lobby-map-request.mjs'

export interface RuleRequest {
  readonly index: number
  readonly value: number
}

export interface LobbyScreenState {
  readonly lobby: LobbyState
  readonly requestedScenario: string | null
  readonly requestedTown: number | null
  readonly requestedDifficulty: number | null
  readonly requestedRule: RuleRequest | null
  readonly ruleFailed: boolean
  readonly generating: boolean
  readonly failure: MapRequestFailure | null
}

export interface LobbyLocks {
  readonly scenario: boolean
  readonly town: boolean
  readonly difficulty: boolean
  readonly players: boolean
  readonly rules: boolean
  readonly start: boolean
  readonly leave: boolean
  readonly generate: boolean
}
