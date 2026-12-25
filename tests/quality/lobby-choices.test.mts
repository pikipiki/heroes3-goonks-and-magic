import { expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createLobbyChoices } from '../../generated/web/lobby-choices.mjs'

const NOTHING = {
  requestedScenario: null,
  requestedTown: null,
  requestedDifficulty: null,
}

const SMALL = { index: 0, name: 'River', width: 36 }
const LARGE = { index: 4, name: 'Dragon Pass', width: 144, castleChoice: true }
const HIDDEN = { index: 9, name: 'Goonks', width: 144, castleChoice: true }
const READY = { lobbyReady: true, maps: [HIDDEN, SMALL, LARGE] }

function setupChoices() {
  const send = vi.fn()

  return { choices: createLobbyChoices(send), send }
}

it('waits for each setting on its own', () => {
  const { choices, send } = setupChoices()

  choices.chooseTown(3)
  choices.chooseDifficulty(4)

  expect(send.mock.calls).toEqual([
    [orderCodes.chooseTown, 3],
    [orderCodes.setDifficulty, 4],
  ])

  choices.settle({ selectedFaction: 3, difficulty: 1 })

  expect(choices.read()).toEqual({ ...NOTHING, requestedDifficulty: 4 })

  choices.settle({ selectedFaction: 3, difficulty: 4 })

  expect(choices.read()).toEqual(NOTHING)
})

it('starts with the largest map that leaves the towns open', () => {
  const { choices, send } = setupChoices()

  choices.chooseFirstScenario(READY)
  choices.chooseFirstScenario(READY)

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseMap, 4)
  expect(choices.read().requestedScenario).toBe('Dragon Pass')

  choices.settle({ ...READY, selectedMap: 'Dragon Pass' })

  expect(choices.read()).toEqual(NOTHING)
})

it('takes the first small map once the whole list is known', () => {
  const { choices, send } = setupChoices()
  const smallMaps = { ...READY, maps: [HIDDEN, SMALL] }

  choices.chooseFirstScenario({ ...smallMaps, mapsLoading: true })

  expect(send).not.toHaveBeenCalled()

  choices.chooseFirstScenario({ ...smallMaps, selectedMap: 'Goonks' })

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseMap, 0)
})

it.each([
  { reason: 'a map is selected', lobby: { ...READY, selectedMap: 'River' } },
  { reason: 'the map is random', lobby: { ...READY, customMap: true } },
  { reason: 'the lobby is not ready', lobby: { maps: [LARGE] } },
  { reason: 'there is no map', lobby: { lobbyReady: true } },
])('leaves the scenario alone when $reason', ({ lobby }) => {
  const { choices, send } = setupChoices()

  choices.chooseFirstScenario(lobby)

  expect(send).not.toHaveBeenCalled()
})

it('starts again after the lobby closes', () => {
  const { choices, send } = setupChoices()

  choices.chooseScenario(SMALL)
  choices.chooseTown(3)
  choices.chooseDifficulty(4)
  choices.forget()

  expect(choices.read()).toEqual(NOTHING)

  send.mockClear()
  choices.chooseFirstScenario(READY)

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseMap, 4)
})
