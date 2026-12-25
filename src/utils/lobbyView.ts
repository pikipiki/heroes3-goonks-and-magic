import { lobbyLocks } from '../browser/lobby-locks.mjs'
import { scenarioDetails } from '../browser/scenario-details.mjs'
import { lobbySeats } from '../browser/scenario-matching.mjs'
import { isVisibleScenario, scenarioTitle } from '../browser/scenario-title.mjs'
import type {
  LobbyScenario,
  LobbyState,
} from '../browser/engine/lobby-schema.mjs'
import type { LobbyLocks, LobbyScreenState } from '../browser/lobby-locks.mjs'
import type { LobbyProgress, LobbyView } from './lobbyView.types'

const NORMAL_DIFFICULTY = 1

function readProgress(
  {
    lobby,
    requestedScenario,
    generating,
    requestedRule,
    failure,
  }: LobbyScreenState,
  locks: LobbyLocks,
): LobbyProgress {
  const { lobbyReady, mapsLoading, selectedMap } = lobby

  if (generating || requestedRule !== null) {
    return 'preparing'
  }

  if (failure !== null) {
    return 'failed'
  }

  if (!lobbyReady || (mapsLoading && !selectedMap)) {
    return 'loading'
  }

  if (requestedScenario !== null) {
    return 'selecting'
  }

  if (!selectedMap) {
    return 'empty'
  }

  return locks.start ? 'applying' : 'ready'
}

function detailsOf(
  { customMap, customMapOptions, lobbyHumanCount }: LobbyState,
  scenario: LobbyScenario | undefined,
  french: boolean,
): string {
  if (!customMap) {
    return scenario
      ? scenarioDetails(lobbySeats(scenario, lobbyHumanCount), french)
      : ''
  }

  if (!customMapOptions) {
    return ''
  }

  const { size, players, humans } = customMapOptions

  return scenarioDetails({ players, humans, width: size, height: size }, french)
}

export function lobbyView(
  screen: LobbyScreenState,
  french: boolean,
): LobbyView {
  const { lobby, requestedScenario, requestedTown, requestedDifficulty } =
    screen
  const { maps = [], selectedMap = '', customMap = false } = lobby
  const locks = lobbyLocks(screen)
  const scenarios = maps.filter(isVisibleScenario)
  const wanted = requestedScenario ?? (customMap ? null : selectedMap)
  const scenario = scenarios.find(({ name }) => name === wanted)
  const selection = customMap ? selectedMap : scenarioTitle(selectedMap)

  return {
    scenarios,
    scenario,
    scenarioName: customMap ? selectedMap : scenarioTitle(scenario?.name),
    scenarioDetails: detailsOf(lobby, scenario, french),
    scenarioBusy:
      requestedScenario !== null ||
      !lobby.lobbyReady ||
      (!selectedMap && lobby.mapsLoading === true),
    selection,
    randomMap: customMap,
    town: requestedTown ?? lobby.selectedFaction,
    towns: lobby.factions ?? [],
    difficulty: requestedDifficulty ?? lobby.difficulty ?? NORMAL_DIFFICULTY,
    players: lobby.players ?? [],
    progress: readProgress(screen, locks),
    locks,
  }
}
