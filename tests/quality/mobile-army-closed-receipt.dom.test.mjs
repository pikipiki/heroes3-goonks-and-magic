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
  'cancels the $name receipt timer when its panel closes',
  async ({ name, expected }) => {
    const unit = { id: 1, name: 'Piquier', count: 8 }
    sendState(
      {
        mode: 'town',
        turn: true,
        armyTownId: 7,
        armies: [
          { id: 0, name: 'Garnison', slots: [unit] },
          { id: 1, name: 'Catherine', slots: [] },
        ],
      },
      environment,
    )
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
  },
)

it.each([
  { name: 'bulk transfer', expected: [58, 0, 1, 0, 0, 0], position: 0 },
  { name: 'troop move', expected: [10, 0, 0, 1, 2, 0], position: 2 },
])(
  'clears the $name receipt timer when the native reply is synchronous',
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
    expect(screen.queryByText(/^Aucun changement confirmé/u)).toBeNull()
    await panelControls.press('Fermer')
  },
)
