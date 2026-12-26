import '@testing-library/jest-dom/vitest'
import { heroArmySlotName } from './hero-army-test-names.mts'
import { expect, it } from 'vitest'
import { screen } from 'storybook/test'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const split = () => screen.getByRole('checkbox', { name: 'Scinder' })

const quantity = () => screen.queryByRole('spinbutton')

const slot = (index) =>
  screen.getAllByRole('button', { name: /^(?:#\d+|Empty slot|Emplacement libre)| × /u })[index]

const openArmy = async (panel) => {
  const player = playerControls(panel)

  await player.press(/^Armée · /u)

  return player.user
}

it.each([
  { reason: 'the turn ends', turn: false, owned: true },
  { reason: 'the hero becomes unowned', turn: true, owned: false },
])('disarms splitting when $reason', async ({ turn, owned }) => {
  const { panel, equipment, command } = setupArmyEquipment()
  const ready = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Piquier', count: 8 }, null] }],
  }

  const troop = () => slot(0)

  equipment.update(ready)

  const user = await openArmy(panel)

  await user.click(troop())
  await user.click(split())

  expect(split().checked).toBe(true)

  await user.click(quantity())

  equipment.update({
    ...ready,
    turn,
    heroWindow: { ...ready.heroWindow, owned },
  })

  expect(quantity()).toBeNull()
  expect(troop().getAttribute('aria-pressed')).toBe('true')
  expect(document.activeElement).toBe(troop())
  expect(split().checked).toBe(false)
  expect(split().disabled).toBe(true)
  expect(command).not.toHaveBeenCalled()

  equipment.update(ready)

  expect(split().disabled).toBe(false)
  expect(split().checked).toBe(false)
  expect(quantity()).toBeNull()

  await user.click(split())

  expect(quantity().value).toBe('4')
})

it('waits for the native army after splitting into a matching stack', async () => {
  const { panel, equipment, command } = setupArmyEquipment()
  const ready = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [
      {
        id: 5,
        slots: [
          { id: 1, name: 'Piquier', count: 8 },
          { id: 1, name: 'Piquier', count: 2 },
        ],
      },
    ],
  }

  equipment.update(ready)

  const user = await openArmy(panel)

  await user.click(slot(0))
  await user.click(split())
  await user.clear(quantity())
  await user.type(quantity(), '3')

  expect(command).not.toHaveBeenCalled()

  await user.click(slot(1))

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 1, 3)
  expect(slot(0)).toHaveAccessibleName(heroArmySlotName('Piquier × 8'))
  expect(slot(1)).toHaveAccessibleName(heroArmySlotName('Piquier × 2'))
  expect(quantity()).toBeNull()

  const receipt = structuredClone(ready)

  receipt.armies[0].slots[0].count = 5
  receipt.armies[0].slots[1].count = 5
  equipment.update(receipt)

  expect(slot(0)).toHaveAccessibleName(heroArmySlotName('Piquier × 5'))
  expect(slot(1)).toHaveAccessibleName(heroArmySlotName('Piquier × 5'))
})

it('merges equal troop types without swapping their provisional counts', async () => {
  const { panel, equipment, command } = setupArmyEquipment()
  const pikeman = { id: 1, name: 'Piquier' }
  const army = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [
      {
        id: 5,
        slots: [
          { ...pikeman, count: 8 },
          { ...pikeman, count: 2 },
        ],
      },
    ],
  }

  equipment.update(army)

  const user = await openArmy(panel)

  await user.click(slot(0))
  await user.click(slot(1))

  expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
  expect(slot(0)).toHaveAccessibleName(heroArmySlotName('Piquier × 8'))
  expect(slot(1)).toHaveAccessibleName(heroArmySlotName('Piquier × 2'))

  equipment.update({
    ...army,
    armies: [{ id: 5, slots: [null, { ...pikeman, count: 10 }] }],
  })

  expect(slot(0)).toHaveAccessibleName(heroArmySlotName('Emplacement libre #1'))
  expect(slot(1)).toHaveAccessibleName(heroArmySlotName('Piquier × 10'))
})
