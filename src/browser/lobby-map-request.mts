import { gameOrders, lobbyOrders, windowOrders } from './engine/game-orders.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { startWait, type TimedWait } from './timed-wait.mjs'

export type LobbyCommand = (action: number, ...values: number[]) => void

export type MapValues = [
  players: number,
  humans: number,
  size: number,
  underground: number,
  faction: number,
]

interface MapOptions {
  readonly players?: number
  readonly humans?: number
  readonly size?: number
  readonly levels?: number
}

interface ListedMap {
  readonly index: number
  readonly name?: string
}

interface ListedFaction {
  readonly id: number
}

export type MapRequestFailure = 'launch' | 'preparation' | 'slow'

export interface MapRequestState {
  readonly mode?: string
  readonly sessionState?: number
  readonly day?: number
  readonly heroId?: number
  readonly lobbyReady?: boolean
  readonly lobbyHumanCount?: number
  readonly selectedMap?: string
  readonly maps?: readonly ListedMap[]
  readonly customMap?: boolean
  readonly customMapOptions?: MapOptions | null
  readonly factions?: readonly ListedFaction[]
  readonly selectedFaction?: number
  readonly difficulty?: number
  readonly wogOptions?: readonly number[]
}

interface MapRequest {
  readonly values: MapValues
  readonly difficulty: number | undefined
  readonly wogOptions: readonly number[] | undefined
  readonly previousMap: string | undefined
  reopening: boolean
  phase: 'closing' | 'opening' | 'configuring' | 'preferences' | 'starting'
  mapRequested?: boolean
  faction?: number | null
  ruleInFlight?: number
}

interface MapRequestOptions<State extends MapRequestState> {
  readonly getState: () => State
  readonly isBlocked: () => boolean
  readonly command: LobbyCommand
  readonly onChange: (state?: State | null) => void
}

const preparationLimit = 30000
const startLimit = 90000
const playingModes = new Set<unknown>(['map', 'town', 'battle'])

const isWhole = (value: number | undefined): value is number =>
  Number.isInteger(value)

const translated = (english: string, french: string) =>
  getLanguage() === 'fr' ? french : english

function failureText(failure: MapRequestFailure): string {
  switch (failure) {
    case 'preparation':
      return translated(
        'Could not prepare the custom map. Try again.',
        'Impossible de préparer la carte personnalisée. Réessaie.',
      )
    case 'launch':
      return translated(
        'The random map could not start. Check the game message, then retry.',
        'La carte aléatoire n’a pas pu démarrer. Vérifie le message du jeu, puis réessaie.',
      )
    case 'slow':
      return translated(
        'Starting took too long. You can retry.',
        'Le lancement prend trop de temps. Tu peux réessayer.',
      )
  }
}

const hasStarted = ({ mode, sessionState, day, heroId }: MapRequestState) =>
  playingModes.has(mode) ||
  (sessionState === 6 && (day !== undefined || heroId !== undefined))

function isConfigured(
  { customMap, customMapOptions }: MapRequestState,
  [players, humans, size, underground]: MapValues,
) {
  return (
    Boolean(customMap) &&
    customMapOptions?.players === players &&
    customMapOptions.humans === humans &&
    customMapOptions.size === size &&
    customMapOptions.levels === (underground ? 2 : 1)
  )
}

const hasPreferences = (
  { selectedFaction, difficulty }: MapRequestState,
  request: MapRequest,
) =>
  (request.faction === null || selectedFaction === request.faction) &&
  (!isWhole(request.difficulty) || difficulty === request.difficulty)

interface RequestStore<State> {
  request: MapRequest | null
  lastState: State | null
  failure: MapRequestFailure | null
  limit?: TimedWait
}

interface RequestContext<State extends MapRequestState> {
  readonly store: RequestStore<State>
  readonly command: LobbyCommand
  readonly onChange: MapRequestOptions<State>['onChange']
}

function finish(
  store: RequestStore<unknown>,
  failure: MapRequestFailure | null = null,
): void {
  store.limit?.cancel()
  store.request = null
  store.failure = failure
}

function limitTo<State extends MapRequestState>(
  { store, onChange }: RequestContext<State>,
  duration: number,
  failure: MapRequestFailure,
) {
  const limit = startWait(duration)
  store.limit = limit
  void limit.finished.then(() => {
    finish(store, failure)
    onChange(store.lastState)
  })
}

function configure(store: RequestStore<unknown>, command: LobbyCommand) {
  const request = required(store.request, 'custom map request')
  request.phase = 'configuring'
  lobbyOrders.setRandomMap(command, request.values)
}

function chooseScenario<State extends MapRequestState>(
  { store, command }: RequestContext<State>,
  request: MapRequest,
  { mode, lobbyReady, maps, selectedMap }: State,
) {
  if (mode !== 'lobby' || !lobbyReady) return

  const map =
    maps?.find(({ name }) => name === request.previousMap) ?? maps?.[0]
  if (selectedMap) configure(store, command)
  else if (!request.mapRequested && map) {
    request.mapRequested = true
    lobbyOrders.chooseMap(command, map.index)
  }
}

function applyPreferences(
  request: MapRequest,
  state: MapRequestState,
  command: LobbyCommand,
) {
  const { difficulty, values } = request
  const [, , , , faction] = values
  request.reopening = false
  request.phase = 'preferences'
  request.faction = state.factions?.some((item) => item.id === faction)
    ? faction
    : null
  if (request.faction !== null && state.selectedFaction !== faction)
    lobbyOrders.chooseTown(command, faction)

  if (isWhole(difficulty) && state.difficulty !== difficulty)
    lobbyOrders.setDifficulty(command, difficulty)
}

function restoreRules(
  request: MapRequest,
  { wogOptions }: MapRequestState,
  command: LobbyCommand,
) {
  const { wogOptions: wanted = [], ruleInFlight } = request
  const mismatch = wanted.findIndex(
    (value, index) =>
      wogOptions?.[index] !== undefined && wogOptions[index] !== value,
  )
  const value = wanted[mismatch]
  if (value === undefined) return true

  if (
    ruleInFlight === undefined ||
    wogOptions?.[ruleInFlight] === wanted[ruleInFlight]
  ) {
    request.ruleInFlight = mismatch
    lobbyOrders.setWogRule(command, mismatch, value)
  }

  return false
}

function observeStart(store: RequestStore<unknown>, state: MapRequestState) {
  if (hasStarted(state)) finish(store)
  else if (state.mode === 'dialog' && state.sessionState !== 5)
    finish(store, 'launch')

  return false
}

function observeReopening<State extends MapRequestState>(
  context: RequestContext<State>,
  request: MapRequest,
  state: State,
) {
  if (request.phase === 'opening') chooseScenario(context, request, state)
  else if (state.mode === 'menu') {
    request.phase = 'opening'
    gameOrders.openNewGame(context.command, request.values[1])
  }

  return true
}

function start<State extends MapRequestState>(
  context: RequestContext<State>,
  request: MapRequest,
) {
  request.phase = 'starting'
  context.store.limit?.cancel()
  limitTo(context, startLimit, 'slow')
  gameOrders.startGame(context.command)
}

function observeRequest<State extends MapRequestState>(
  context: RequestContext<State>,
  state: State,
) {
  const { store, command } = context
  store.lastState = state
  if (!store.request) return false

  const { phase, values, reopening } = store.request
  if (phase === 'starting') return observeStart(store, state)

  if (state.mode === 'dialog') {
    finish(store, 'preparation')

    return false
  }

  if (phase === 'closing' || phase === 'opening')
    return observeReopening(context, store.request, state)

  if (state.mode !== 'lobby') {
    finish(store)

    return false
  }

  if (phase === 'configuring') {
    if (!isConfigured(state, values)) return reopening

    applyPreferences(store.request, state, command)
  }

  const request = required(store.request, 'custom map request')
  if (restoreRules(request, state, command) && hasPreferences(state, request))
    start(context, request)

  return false
}

export function createMapRequest<State extends MapRequestState>({
  getState,
  isBlocked,
  command,
  onChange,
}: MapRequestOptions<State>) {
  const store: RequestStore<State> = {
    request: null,
    lastState: null,
    failure: null,
  }
  const context = { store, command, onChange }

  function generate(values: MapValues) {
    const state = getState()
    if (store.request || !state.lobbyReady || isBlocked()) return

    try {
      sessionStorage.setItem('heroes-goonk.lobby-draft', JSON.stringify(values))
    } catch {}

    const reopening = values[1] !== state.lobbyHumanCount
    store.request = {
      values,
      difficulty: state.difficulty,
      wogOptions: state.wogOptions?.slice(),
      previousMap: state.selectedMap,
      reopening,
      phase: reopening ? 'closing' : 'configuring',
    }
    store.failure = null
    onChange()
    limitTo(context, preparationLimit, 'preparation')
    if (reopening) windowOrders.cancel(command)
    else configure(store, command)
  }

  return {
    observe: (state: State) => observeRequest(context, state),
    generate,
    abandon: () => finish(store),
    get pending() {
      return Boolean(store.request)
    },
    get starting() {
      return store.request?.phase === 'starting'
    },
    get error() {
      return store.failure ? failureText(store.failure) : ''
    },
    get failure() {
      return store.failure
    },
  }
}
