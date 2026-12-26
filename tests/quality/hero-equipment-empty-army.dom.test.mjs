import '@testing-library/jest-dom/vitest'
import { heroArmySlotName } from './hero-army-test-names.mts'
import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

async function openArmy(panel) {
  const player = playerControls(panel)

  await player.press(/^Army · /u)

  return {
    click: player.user.click,
    slot: () => player.button(/#1(?:$|\s)|^(?:Archer|Pikeman) × /u),
    inspect: () => player.button('🔍 Details'),
    manage: () => player.button('Manage troop'),
    upgrade: () => player.button('Upgrade all'),
  }
}

it('waits for the hero army snapshot before inspecting or managing a troop', async () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('en')
  const hero = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
  }

  equipment.update(hero)

  const { click, slot, inspect, manage, upgrade } = await openArmy(panel)

  expect(slot()).toHaveAccessibleName(heroArmySlotName('Empty slot #1'))
  expect(inspect().disabled).toBe(true)
  expect(manage().disabled).toBe(true)
  expect(upgrade().disabled).toBe(true)

  await click(slot())

  expect(slot().ariaPressed).toBe('false')
  expect(command).not.toHaveBeenCalled()
  expect(onManage).not.toHaveBeenCalled()
  expect(onUpgradeAll).not.toHaveBeenCalled()

  equipment.update({
    ...hero,
    armies: [{ id: 21, slots: [{ id: 2, name: 'Archer', count: 4 }] }],
  })

  expect(slot()).toHaveAccessibleName(heroArmySlotName('Archer × 4'))

  await click(slot())
  await click(manage())
  await click(inspect())

  expect(onManage).toHaveBeenCalledExactlyOnceWith(21, 0)
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)
})

it('waits for the right army when a different hero has the same name', async () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('en')
  const archer = { id: 2, name: 'Archer', count: 4 }
  const pikeman = { id: 1, name: 'Pikeman', count: 8 }
  const otherArmy = { id: 24, name: 'Orrin', slots: [archer] }
  const ownerArmy = { id: 21, name: 'Orrin', slots: [pikeman] }
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
    armies: [otherArmy],
  }

  equipment.update(state)

  const { click, slot, inspect, manage, upgrade } = await openArmy(panel)

  expect(slot()).toHaveAccessibleName(heroArmySlotName('Empty slot #1'))

  await click(slot())

  expect(inspect().disabled).toBe(true)
  expect(manage().disabled).toBe(true)
  expect(upgrade().disabled).toBe(true)

  equipment.update({ ...state, armies: [otherArmy, ownerArmy] })

  expect(slot()).toHaveAccessibleName(heroArmySlotName('Pikeman × 8'))

  await click(slot())
  await click(inspect())
  await click(manage())
  await click(upgrade())

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)
  expect(onManage).toHaveBeenCalledExactlyOnceWith(21, 0)
  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(21)
})
