import { isVisibleScenario } from './scenario-title.mjs'
import type { LobbyLocks, LobbyScreenState } from './lobby-locks.types.mjs'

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
