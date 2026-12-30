import '@testing-library/jest-dom/vitest'
import { screen, userEvent } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  armySlots,
  quantity,
  setupArmyEquipment,
  splitToggle,
} from './hero-equipment-army-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'

const user = userEvent.setup()

const openTab = (name: RegExp): Promise<void> =>
  user.click(screen.getByRole('button', { name }))

const armyTab = /^Army · /u
const backpackTab = /^Backpack · /u

it('restores each tab’s scroll position after refreshing a hero’s army', async () => {
  const { equipment, command } = setupArmyEquipment('en')
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
    armies: [{ id: 21, slots: [{ id: 2, name: 'Archer', count: 4 }] }],
  }

  const grid = () =>
    screen.queryByRole('region', { name: /^(?:Army|Backpack artefacts)$/u })

  equipment.update(state)
  await openTab(backpackTab)
  required(grid(), 'equipment grid').scrollTop = 42
  await openTab(armyTab)

  const originalArmyGrid = grid()

  if (originalArmyGrid === null) {
    throw new Error('Missing army grid')
  }

  originalArmyGrid.scrollTop = 73

  const receipt = structuredClone(state)

  if (
    receipt.armies[0] === undefined ||
    receipt.armies[0].slots[0] === undefined
  ) {
    throw new Error('Missing archer stack')
  }

  receipt.armies[0].slots[0].count = 3
  equipment.update(receipt)

  expect(grid()).toBe(originalArmyGrid)

  const updatedArmy = grid()

  if (updatedArmy === null) {
    throw new Error('Missing equipment grid')
  }

  expect(updatedArmy.scrollTop).toBe(73)
  expect(armySlots()[0]).toHaveAccessibleName('Archer × 3')

  await openTab(backpackTab)

  const restoredPack = grid()

  if (restoredPack === null) {
    throw new Error('Missing equipment grid')
  }

  expect(restoredPack.scrollTop).toBe(42)

  await openTab(armyTab)

  const restoredArmy = grid()

  if (restoredArmy === null) {
    throw new Error('Missing equipment grid')
  }

  expect(restoredArmy.scrollTop).toBe(73)
  expect(command).not.toHaveBeenCalled()
})

it('releases troop controls while another native screen owns the view', async () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const archer = { id: 2, name: 'Archer', count: 8 }
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
    armies: [{ id: 21, slots: [archer] }],
  }

  const grid = () =>
    screen.queryByRole('region', { name: /^(?:Army|Backpack artefacts)$/u })

  const slot = (): HTMLButtonElement =>
    required(armySlots()[0], 'first army slot')

  const inspect = () => screen.getByRole('button', { name: /Details$/u })

  equipment.update(state)
  await openTab(armyTab)
  await user.click(slot())
  await user.click(splitToggle())
  required(grid(), 'equipment grid').scrollTop = 42

  const oldInspect = inspect()
  const oldSplit = splitToggle()

  equipment.update({
    mode: 'creature',
    turn: true,
    armies: [{ id: 21, slots: [archer] }],
  })
  await user.click(oldInspect)

  expect(command).not.toHaveBeenCalled()
  expect(oldInspect.isConnected).toBe(false)
  expect(oldSplit.isConnected).toBe(false)
  expect(grid()).toBeNull()

  equipment.update(state)

  const reopenedArmy = grid()

  if (reopenedArmy === null) {
    throw new Error('Missing equipment grid')
  }

  expect(reopenedArmy.scrollTop).toBe(42)
  expect(slot().ariaPressed).toBe('true')
  expect(splitToggle().checked).toBe(true)
  expect(quantity().value).toBe('4')

  await user.click(inspect())

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)
})

it.each([
  { operation: 'move', intent: 10, amount: 0 },
  { operation: 'split', intent: 11, amount: 4 },
])(
  'keeps the hero controls detached when a troop $operation closes the native screen',
  async ({ intent, amount }) => {
    const { panel, equipment, command } = setupArmyEquipment('en')
    const archer = { id: 2, name: 'Archer', count: 8 }
    const hero = {
      mode: 'hero',
      turn: true,
      heroWindow: { id: 21, name: 'Orrin', owned: true },
      armies: [{ id: 21, slots: [archer] }],
    }

    const slot = (number: 0 | 1): HTMLButtonElement =>
      required(armySlots()[number], 'army slot')

    equipment.update(hero)
    await openTab(armyTab)
    await user.click(slot(0))

    if (amount > 0) await user.click(splitToggle())

    command.mockImplementationOnce(() => {
      equipment.update({ mode: 'map', turn: true })
    })

    await user.click(slot(1))

    expect(command).toHaveBeenCalledExactlyOnceWith(
      intent,
      21,
      0,
      21,
      1,
      amount,
    )
    expect(screen.queryByRole('region', { name: 'Army' })).toBeNull()
    expect(panel.isConnected).toBe(false)

    equipment.update({
      ...hero,
      armies: [{ id: 21, slots: [archer] }],
    })

    expect(slot(0).ariaPressed).toBe('false')
    expect(splitToggle().checked).toBe(false)
  },
)
