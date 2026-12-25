import { lobbyOrders } from './engine/game-orders.mjs'
import { createOrderWait } from './engine/order-wait.mjs'
import { MAP_SIZES } from './random-map-draft.mjs'
import { isVisibleScenario } from './scenario-title.mjs'
import type { LobbyScenario, LobbyState } from './engine/lobby-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'

export interface LobbyRequests {
  readonly requestedScenario: string | null
  readonly requestedTown: number | null
  readonly requestedDifficulty: number | null
}

export type RequestedScenario = Pick<LobbyScenario, 'index' | 'name'>

export interface LobbyChoices {
  readonly read: () => LobbyRequests
  readonly settle: (lobby: LobbyState) => void
  readonly chooseFirstScenario: (lobby: LobbyState) => void
  readonly forget: () => void
  readonly chooseScenario: (scenario: RequestedScenario) => void
  readonly chooseTown: (town: number) => void
  readonly chooseDifficulty: (difficulty: number) => void
}

interface ScenarioRequest {
  readonly name: string
}

interface SettingRequest {
  readonly value: number
}

function isLargeWithTowns({ width, castleChoice }: LobbyScenario): boolean {
  return width === MAP_SIZES.extraLarge && castleChoice === true
}

function hasScenario(lobby: LobbyState, { name }: ScenarioRequest): boolean {
  return lobby.selectedMap === name
}

function hasTown(lobby: LobbyState, { value }: SettingRequest): boolean {
  return lobby.selectedFaction === value
}

function hasDifficulty(lobby: LobbyState, { value }: SettingRequest): boolean {
  return lobby.difficulty === value
}

export function createLobbyChoices(send: SendOrder): LobbyChoices {
  const scenario = createOrderWait<ScenarioRequest, LobbyState>({
    isObserved: hasScenario,
  })

  const town = createOrderWait<SettingRequest, LobbyState>({
    isObserved: hasTown,
  })

  const difficulty = createOrderWait<SettingRequest, LobbyState>({
    isObserved: hasDifficulty,
  })

  let hasFirstScenario = false

  function read(): LobbyRequests {
    return {
      requestedScenario: scenario.pending?.name ?? null,
      requestedTown: town.pending?.value ?? null,
      requestedDifficulty: difficulty.pending?.value ?? null,
    }
  }

  function settle(lobby: LobbyState): void {
    scenario.settle(lobby)
    town.settle(lobby)
    difficulty.settle(lobby)
  }

  function forget(): void {
    hasFirstScenario = false
    scenario.forget()
    town.forget()
    difficulty.forget()
  }

  function chooseScenario({ index, name }: RequestedScenario): void {
    hasFirstScenario = true
    scenario.begin({ name })
    lobbyOrders.chooseMap(send, index)
  }

  function chooseFirstScenario(lobby: LobbyState): void {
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

  function chooseTown(value: number): void {
    town.begin({ value })
    lobbyOrders.chooseTown(send, value)
  }

  function chooseDifficulty(value: number): void {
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
