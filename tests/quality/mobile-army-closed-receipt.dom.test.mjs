import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'
import { armySlot, playerControls } from './mobile-user-fixtures.mjs'

let environment
let navigation
let navigationArea

beforeAll(async () => {
  const game = await openGame()

  environment = game.env
  navigationArea = game.navigation
  navigation = playerControls(navigationArea)
})

afterAll(() => closeGame(environment))

const openArmy = async () => {
  await navigation.choose(navigationArea, /(?:Armée|Garnison)/u)

  return screen.getByRole('dialog')
}

const transferAll = (panel) =>
  playerControls(panel).press('Tout transférer : Garnison → Catherine')

it.each([
  { name: 'bulk transfer', expected: [58, 0, 1, 0, 0, 0] },
  { name: 'troop move', expected: [10, 0, 0, 1, 2, 0] },
])(
  'forgets the $name receipt when its panel closes',
  async ({ name, expected }) => {
    const unit = { id: 1, name: 'Piquier', count: 8 }
    const state = {
      mode: 'town',
      turn: true,
      armyTownId: 7,
      armies: [
        { id: 0, name: 'Garnison', slots: [unit] },
        { id: 1, name: 'Catherine', slots: [] },
      ],
    }

    sendState(state, environment)

    const panel = await openArmy()
    const panelControls = playerControls(panel)
    const command = environment.runtime._vcmiMobileCommand

    command.mockClear()

    if (name === 'bulk transfer') {
      await transferAll(panel)
    } else {
      await panelControls.user.click(armySlot('Garnison', 1))
      await panelControls.user.click(armySlot('Catherine', 3))
    }

    expect(command).toHaveBeenCalledExactlyOnceWith(...expected)
    expect(panel.getAttribute('aria-busy')).toBe('true')

    await panelControls.press('Fermer')
    vi.advanceTimersByTime(8000)

    expect(panel.hasAttribute('aria-busy')).toBe(false)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByText(/^Aucun changement confirmé/u)).toBeNull()
    expect(command).toHaveBeenCalledOnce()

    await openArmy()
    sendState(state, environment)

    expect(armySlot('Garnison', 1).disabled).toBe(false)
    expect(screen.queryByText(/^Aucun changement confirmé/u)).toBeNull()

    await panelControls.press('Fermer')
  },
)

it.each([
  { name: 'bulk transfer', expected: [58, 0, 1, 0, 0, 0], position: 0 },
  { name: 'troop move', expected: [10, 0, 0, 1, 2, 0], position: 2 },
])(
  'clears the $name receipt when the native reply is synchronous',
  async ({ name, expected, position }) => {
    const unit = { id: 1, name: 'Piquier', count: 8 }
    const state = {
      mode: 'town',
      turn: true,
      armyTownId: 7,
      armies: [
        { id: 0, name: 'Garnison', slots: [unit] },
        { id: 1, name: 'Catherine', slots: [] },
      ],
    }

    sendState(state, environment)

    const panel = await openArmy()
    const panelControls = playerControls(panel)
    const command = environment.runtime._vcmiMobileCommand

    command.mockClear()

    const receipt = structuredClone(state)

    receipt.armies[0].slots[0] = null
    receipt.armies[1].slots = Array(position + 1).fill(null)
    receipt.armies[1].slots[position] = unit
    command.mockImplementationOnce(() => sendState(receipt, environment))

    if (name === 'bulk transfer') {
      await transferAll(panel)
    } else {
      await panelControls.user.click(armySlot('Garnison', 1))
      await panelControls.user.click(armySlot('Catherine', 3))
    }

    expect(command).toHaveBeenCalledExactlyOnceWith(...expected)
    expect(panel.hasAttribute('aria-busy')).toBe(false)
    expect(armySlot('Catherine', position + 1).textContent).toContain('Piquier')

    vi.advanceTimersByTime(8000)
    sendState(receipt, environment)

    expect(screen.queryByText(/^Aucun changement confirmé/u)).toBeNull()

    await panelControls.press('Fermer')
  },
)

it('releases the army and reports an unconfirmed transfer or move at the same moment', async () => {
  const state = {
    mode: 'town',
    turn: true,
    armyTownId: 7,
    armies: [
      {
        id: 0,
        name: 'Garnison',
        slots: [{ id: 1, name: 'Piquier', count: 8 }],
      },
      { id: 1, name: 'Catherine', slots: [] },
    ],
  }

  const publishAfter = (milliseconds) => {
    vi.advanceTimersByTime(milliseconds)
    sendState(state, environment)
  }

  sendState(state, environment)

  const panel = await openArmy()
  const { user, press } = playerControls(panel)
  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()
  await transferAll(panel)

  expect(command).toHaveBeenCalledExactlyOnceWith(58, 0, 1, 0, 0, 0)

  publishAfter(7999)

  expect(panel.getAttribute('aria-busy')).toBe('true')
  expect(armySlot('Garnison', 1).disabled).toBe(true)
  expect(screen.queryByText(/^Aucun changement confirmé/u)).toBeNull()

  publishAfter(1)

  expect(panel.hasAttribute('aria-busy')).toBe(false)
  expect(screen.getByText(/Vérifie les emplacements disponibles/u)).toBeTruthy()

  await user.click(armySlot('Garnison', 1))
  publishAfter(8000)

  expect(armySlot('Garnison', 1).getAttribute('aria-pressed')).toBe('true')

  await user.click(armySlot('Catherine', 4))

  expect(command).toHaveBeenLastCalledWith(10, 0, 0, 1, 3, 0)

  publishAfter(8000)

  expect(panel.hasAttribute('aria-busy')).toBe(false)
  expect(screen.getByText(/Vérifie la destination/u)).toBeTruthy()

  await press('Fermer')
})
