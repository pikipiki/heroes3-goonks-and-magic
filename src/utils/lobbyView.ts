import { lobbyLocks } from '../browser/lobby-locks.mjs'
import { scenarioDetails } from '../browser/scenario-details.mjs'
import { lobbySeats } from '../browser/scenario-matching.mjs'
import { isVisibleScenario, scenarioTitle } from '../browser/scenario-title.mjs'
import type {
  LobbyScenario,
  LobbyState,
} from '../browser/engine/lobby-schema.mjs'
import type {
  LobbyLocks,
  LobbyScreenState,
} from '../browser/lobby-locks.types.mjs'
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

  const awaitsFirstMap = mapsLoading && !selectedMap

  if (!lobbyReady || awaitsFirstMap) {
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

  const title = scenarioTitle(scenario.name)
  const details = scenarioDetails(seats, french)

  return {
    index: scenario.index,
    name: scenario.name,
    title,
    details,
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

  const values = wogOptions.map((value, index) =>
    requestedRule?.index === index ? requestedRule.value : value,
  )
  const status = ruleStatus(screen)

  return {
    values,
    status,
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

  const scenarioName = customMap ? selectedMap : (scenario?.title ?? '')
  const scenarioBusy =
    requestedScenario !== null ||
    !lobby.lobbyReady ||
    (!selectedMap && lobby.mapsLoading === true)
  const town = requestedTown ?? lobby.selectedFaction
  const towns = lobby.factions ?? []
  const difficulty =
    requestedDifficulty ?? lobby.difficulty ?? NORMAL_DIFFICULTY
  const rules = readRules(screen)
  const progress = readProgress(screen, locks)

  const shownDetails = detailsOf(lobby, scenario, french)
  const shownPlayers = lobby.players ?? []

  return {
    scenarios,
    scenario,
    scenarioName,
    scenarioDetails: shownDetails,
    scenarioBusy,
    selection,
    randomMap: customMap,
    town,
    towns,
    difficulty,
    players: shownPlayers,
    rules,
    generating: screen.generating,
    progress,
    locks,
  }
}
