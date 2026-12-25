import { lobbyLocks } from '../browser/lobby-locks.mjs'
import { scenarioDetails } from '../browser/scenario-details.mjs'
import { lobbySeats } from '../browser/scenario-matching.mjs'
import { isVisibleScenario, scenarioTitle } from '../browser/scenario-title.mjs'
import type {
  LobbyScenario,
  LobbyState,
} from '../browser/engine/lobby-schema.mjs'
import type { LobbyLocks, LobbyScreenState } from '../browser/lobby-locks.mjs'
import type {
  LobbyProgress,
  LobbyRules,
  LobbyView,
  RuleStatus,
  ScenarioChoice,
} from './lobbyView.types'

const NORMAL_DIFFICULTY = 1
const FEWEST_RULES = 6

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

function scenarioChoice(
  scenario: LobbyScenario,
  lobbyHumanCount: number | undefined,
  french: boolean,
): ScenarioChoice {
  const seats = lobbySeats(scenario, lobbyHumanCount)

  return {
    index: scenario.index,
    name: scenario.name,
    title: scenarioTitle(scenario.name),
    details: scenarioDetails(seats, french),
    path: scenario.path,
    seats,
  }
}

function detailsOf(
  { customMap, customMapOptions }: LobbyState,
  scenario: ScenarioChoice | undefined,
  french: boolean,
): string {
  if (!customMap) {
    return scenario?.details ?? ''
  }

  if (!customMapOptions) {
    return ''
  }

  const { size, players, humans } = customMapOptions

  return scenarioDetails({ players, humans, width: size, height: size }, french)
}

function ruleStatus({
  requestedRule,
  ruleFailed,
}: LobbyScreenState): RuleStatus {
  if (requestedRule !== null) {
    return 'pending'
  }

  return ruleFailed ? 'failed' : 'settled'
}

function readRules(screen: LobbyScreenState): LobbyRules | null {
  const { lobby, requestedRule } = screen
  const { wogOptions = [], wogOptionsEditable } = lobby

  if (!wogOptionsEditable || wogOptions.length < FEWEST_RULES) {
    return null
  }

  return {
    values: wogOptions.map((value, index) =>
      requestedRule?.index === index ? requestedRule.value : value,
    ),
    status: ruleStatus(screen),
  }
}

export function lobbyView(
  screen: LobbyScreenState,
  french: boolean,
): LobbyView {
  const { lobby, requestedScenario, requestedTown, requestedDifficulty } =
    screen
  const { maps = [], selectedMap = '', customMap = false } = lobby
  const locks = lobbyLocks(screen)
  const visible = maps.filter(isVisibleScenario)
  const scenarios = visible.map((entry) =>
    scenarioChoice(entry, lobby.lobbyHumanCount, french),
  )
  const wanted = requestedScenario ?? (customMap ? null : selectedMap)
  const scenario = scenarios[visible.findIndex(({ name }) => name === wanted)]
  const selection = customMap ? selectedMap : scenarioTitle(selectedMap)

  return {
    scenarios,
    scenario,
    scenarioName: customMap ? selectedMap : (scenario?.title ?? ''),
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
    rules: readRules(screen),
    generating: screen.generating,
    progress: readProgress(screen, locks),
    locks,
  }
}
