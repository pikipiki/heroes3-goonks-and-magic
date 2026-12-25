import { lobbyOrders } from './engine/game-orders.mjs'
import { createOrderWait } from './engine/order-wait.mjs'
import { MAP_SIZES } from './random-map-draft.mjs'
import { isVisibleScenario } from './scenario-title.mjs'
function isLargeWithTowns({ width, castleChoice }) {
  return width === MAP_SIZES.extraLarge && castleChoice === true
}
function hasScenario(lobby, { name }) {
  return lobby.selectedMap === name
}
function hasTown(lobby, { value }) {
  return lobby.selectedFaction === value
}
function hasDifficulty(lobby, { value }) {
  return lobby.difficulty === value
}
export function createLobbyChoices(send) {
  const scenario = createOrderWait({
    isObserved: hasScenario,
  })
  const town = createOrderWait({
    isObserved: hasTown,
  })
  const difficulty = createOrderWait({
    isObserved: hasDifficulty,
  })
  let hasFirstScenario = false
  function read() {
    return {
      requestedScenario: scenario.pending?.name ?? null,
      requestedTown: town.pending?.value ?? null,
      requestedDifficulty: difficulty.pending?.value ?? null,
    }
  }
  function settle(lobby) {
    scenario.settle(lobby)
    town.settle(lobby)
    difficulty.settle(lobby)
  }
  function forget() {
    hasFirstScenario = false
    scenario.forget()
    town.forget()
    difficulty.forget()
  }
  function chooseScenario({ index, name }) {
    hasFirstScenario = true
    scenario.begin({ name })
    lobbyOrders.chooseMap(send, index)
  }
  function chooseFirstScenario(lobby) {
    const { lobbyReady, customMap, maps = [], selectedMap } = lobby
    if (hasFirstScenario || !lobbyReady || customMap) {
      return
    }
    const visible = maps.filter(isVisibleScenario)
    const preferred = visible.find(isLargeWithTowns)
    if (!preferred && lobby.mapsLoading) {
      return
    }
    const first = preferred ?? visible[0]
    const keepsMap = selectedMap && isVisibleScenario({ name: selectedMap })
    hasFirstScenario = true
    if (first && !keepsMap) {
      chooseScenario(first)
    }
  }
  function chooseTown(value) {
    town.begin({ value })
    lobbyOrders.chooseTown(send, value)
  }
  function chooseDifficulty(value) {
    difficulty.begin({ value })
    lobbyOrders.setDifficulty(send, value)
  }
  return {
    read,
    settle,
    chooseFirstScenario,
    forget,
    chooseScenario,
    chooseTown,
    chooseDifficulty,
  }
}
