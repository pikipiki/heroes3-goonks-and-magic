import { gameOrders, lobbyOrders, windowOrders } from './engine/game-orders.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { startWait } from './timed-wait.mjs'
const preparationLimit = 30000
const startLimit = 90000
const playingModes = new Set(['map', 'town', 'battle'])
const isWhole = (value) => Number.isInteger(value)
const translated = (english, french) =>
  getLanguage() === 'fr' ? french : english
function failureText(failure) {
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
const hasStarted = ({ mode, sessionState, day, heroId }) =>
  playingModes.has(mode) ||
  (sessionState === 6 && (day !== undefined || heroId !== undefined))
function isConfigured(
  { customMap, customMapOptions },
  [players, humans, size, underground],
) {
  return (
    Boolean(customMap) &&
    customMapOptions?.players === players &&
    customMapOptions.humans === humans &&
    customMapOptions.size === size &&
    customMapOptions.levels === (underground ? 2 : 1)
  )
}
const hasPreferences = ({ selectedFaction, difficulty }, request) =>
  (request.faction === null || selectedFaction === request.faction) &&
  (!isWhole(request.difficulty) || difficulty === request.difficulty)
function finish(store, failure = null) {
  store.limit?.cancel()
  store.request = null
  store.failure = failure
}
function limitTo({ store, onChange }, duration, failure) {
  const limit = startWait(duration)
  store.limit = limit
  void limit.finished.then(() => {
    finish(store, failure)
    onChange(store.lastState)
  })
}
function configure(store, command) {
  const request = required(store.request, 'custom map request')
  request.phase = 'configuring'
  lobbyOrders.setRandomMap(command, request.values)
}
function chooseScenario(
  { store, command },
  request,
  { mode, lobbyReady, maps, selectedMap },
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
function applyPreferences(request, state, command) {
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
function restoreRules(request, { wogOptions }, command) {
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
function observeStart(store, state) {
  if (hasStarted(state)) finish(store)
  else if (state.mode === 'dialog' && state.sessionState !== 5)
    finish(store, 'launch')
  return false
}
function observeReopening(context, request, state) {
  if (request.phase === 'opening') chooseScenario(context, request, state)
  else if (state.mode === 'menu') {
    request.phase = 'opening'
    gameOrders.openNewGame(context.command, request.values[1])
  }
  return true
}
function start(context, request) {
  request.phase = 'starting'
  context.store.limit?.cancel()
  limitTo(context, startLimit, 'slow')
  gameOrders.startGame(context.command)
}
function observeRequest(context, state) {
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
export function createMapRequest({ getState, isBlocked, command, onChange }) {
  const store = {
    request: null,
    lastState: null,
    failure: null,
  }
  const context = { store, command, onChange }
  function generate(values) {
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
  function observe(state) {
    return observeRequest(context, state)
  }
  function abandon() {
    finish(store)
  }
  return {
    observe,
    generate,
    abandon,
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
