import { afterEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createMapRequest } from '../../generated/web/lobby-map-request.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

const TOWN = 3
const NO_TOWN = -1
const RUNNING_SESSION = 6
const LOADING_SESSION = 5

const LOBBY = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'Dragon Pass',
}

const CONFIGURED = {
  ...LOBBY,
  customMap: true,
  customMapOptions: { players: 2, humans: 1, size: 72, levels: 1 },
}

type EngineState = Parameters<ReturnType<typeof createMapRequest>['observe']>[0]

function createRequest(state: EngineState, blocked = false) {
  controlNetworkLimits()

  function getState(): EngineState {
    return state
  }

  function isBlocked(): boolean {
    return blocked
  }

  const command = vi.fn()
  const request = createMapRequest({
    getState,
    isBlocked,
    command,
    onChange: vi.fn(),
  })

  return { command, request }
}

function startMap() {
  const { command, request } = createRequest(LOBBY)

  request.generate([2, 1, 72, 0, NO_TOWN])
  request.observe(CONFIGURED)

  expect(request.starting).toBe(true)

  return { command, request }
}

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

it('waits while the adventure loads, then ends with its first hero', () => {
  const { request } = startMap()

  request.observe({ mode: 'dialog', sessionState: LOADING_SESSION })
  request.observe({ mode: 'loading', sessionState: RUNNING_SESSION })

  expect(request.starting).toBe(true)

  request.observe({
    mode: 'loading',
    sessionState: RUNNING_SESSION,
    heroId: 0,
  })

  expect(request.pending).toBe(false)
  expect(request.failure).toBeNull()
})

it('says that the launch failed when the engine asks a question', () => {
  const { request } = startMap()

  request.observe({ mode: 'dialog', sessionState: RUNNING_SESSION })

  expect(request.pending).toBe(false)
  expect(request.failure).toBe('launch')
})

it('takes the wanted castle before starting an underground map', () => {
  const { command, request } = createRequest(LOBBY)

  request.generate([2, 1, 72, 1, TOWN])

  const underground = {
    ...CONFIGURED,
    customMapOptions: { ...CONFIGURED.customMapOptions, levels: 2 },
    factions: [{ id: TOWN }],
    selectedFaction: 0,
  }

  request.observe(CONFIGURED)

  expect(command).toHaveBeenCalledExactlyOnceWith(
    orderCodes.setRandomMap,
    ...[2, 1, 72, 1, TOWN],
  )

  request.observe(underground)

  expect(command).toHaveBeenLastCalledWith(orderCodes.chooseTown, TOWN)

  request.observe({ ...underground, selectedFaction: TOWN })

  expect(command).toHaveBeenLastCalledWith(orderCodes.startGame)
})

it('forgets the map when the player leaves the lobby', () => {
  const { request } = createRequest(LOBBY)

  request.generate([2, 1, 72, 0, NO_TOWN])
  request.observe({ mode: 'menu' })

  expect(request.pending).toBe(false)
  expect(request.failure).toBeNull()
})

it('waits for the reopened lobby before choosing a map', () => {
  const { command, request } = createRequest({ ...LOBBY, lobbyHumanCount: 2 })

  request.generate([2, 1, 72, 0, NO_TOWN])
  request.observe(LOBBY)

  expect(command).toHaveBeenCalledExactlyOnceWith(orderCodes.cancel)

  request.observe({ mode: 'menu' })
  command.mockClear()
  request.observe({ ...LOBBY, lobbyReady: false })

  expect(command).not.toHaveBeenCalled()

  request.observe({
    ...LOBBY,
    selectedMap: '',
    maps: [{ index: 4, name: 'River' }],
  })

  expect(command).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseMap, 4)
})

it.each([
  {
    reason: 'the lobby is not ready',
    state: { mode: 'lobby' },
    blocked: false,
  },
  { reason: 'other settings are waiting', state: LOBBY, blocked: true },
])('sends nothing while $reason', ({ state, blocked }) => {
  const { command, request } = createRequest(state, blocked)

  request.generate([2, 1, 72, 0, NO_TOWN])

  expect(command).not.toHaveBeenCalled()
  expect(request.pending).toBe(false)
})
