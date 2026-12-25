import { isVisibleScenario } from './scenario-title.mjs'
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

export const EMPTY_LOBBY: LobbyScreenState = {
  lobby: {},
  requestedScenario: null,
  requestedTown: null,
  requestedDifficulty: null,
  requestedRule: null,
  ruleFailed: false,
  generating: false,
  failure: null,
}

export function lobbyLocks(screen: LobbyScreenState): LobbyLocks {
  const { requestedScenario, requestedTown, requestedDifficulty } = screen
  const { requestedRule, generating } = screen
  const { lobbyReady, selectedMap } = screen.lobby
  const preparing = generating || requestedRule !== null
  const changing = requestedScenario !== null || requestedTown !== null
  const unavailable = preparing || !lobbyReady
  const difficulty = unavailable || requestedDifficulty !== null
  const start =
    difficulty ||
    changing ||
    !selectedMap ||
    !isVisibleScenario({ name: selectedMap })

  return {
    scenario: unavailable || changing,
    town: unavailable || changing,
    difficulty,
    players: generating || changing || !lobbyReady,
    rules: unavailable || changing,
    start,
    leave: preparing,
    generate: start,
  }
}
