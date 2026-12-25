import { expect, it, vi } from 'vitest'
import { orderCodes } from '../../web/engine/order-codes.mjs'
import { createPlayerChoices } from '../../web/lobby-player-choices.mjs'

const RED = { color: 0, name: 'Red', faction: 3, incomePercent: 100 }
const BLUE = { color: 1, name: 'Blue', faction: -1 }
const LOBBY = { selectedMap: 'Dragon Pass', players: [RED, BLUE] }

function setupPlayers() {
  const send = vi.fn()
  const choices = createPlayerChoices(send)
  choices.settle(LOBBY)

  return { choices, send }
}

it('shows a choice at once and sends its order', () => {
  const { choices, send } = setupPlayers()

  choices.chooseTown(0, 7)
  choices.chooseIncome(1, 70)

  expect(send.mock.calls).toEqual([
    [orderCodes.setPlayerTown, 0, 7],
    [orderCodes.setPlayerIncome, 1, 70],
  ])
  expect(choices.show(LOBBY)).toEqual({
    ...LOBBY,
    players: [
      { ...RED, faction: 7 },
      { ...BLUE, incomePercent: 70 },
    ],
  })
})

it('keeps the last choice until the engine changes the setting', () => {
  const { choices } = setupPlayers()

  choices.chooseTown(0, 7)
  choices.chooseTown(0, 8)
  choices.settle(LOBBY)

  expect(choices.show(LOBBY)).toEqual({
    ...LOBBY,
    players: [{ ...RED, faction: 8 }, BLUE],
  })

  const applied = { ...LOBBY, players: [{ ...RED, faction: 7 }, BLUE] }
  choices.settle(applied)

  expect(choices.show(applied)).toBe(applied)
})

it('drops the waiting choices of another map', () => {
  const { choices } = setupPlayers()

  choices.chooseIncome(0, 85)

  const other = { ...LOBBY, selectedMap: 'River' }
  choices.settle(other)

  expect(choices.show(other)).toBe(other)
})

it('sends the order of a player who has just left without waiting for it', () => {
  const { choices, send } = setupPlayers()

  choices.settle({})
  choices.chooseTown(0, 7)

  expect(send).toHaveBeenCalledOnce()
  expect(choices.show({})).toEqual({})
})
