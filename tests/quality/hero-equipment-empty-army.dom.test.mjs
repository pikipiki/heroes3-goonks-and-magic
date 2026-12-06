import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it('waits for the hero army snapshot before inspecting or managing a troop', () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('en')
  const hero = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
  }
  const slot = () => panel.querySelector('[data-army-slot="0"]')
  const inspect = () => panel.querySelector('[data-hero-army-details]')
  const manage = () => panel.querySelector('[data-hero-manage-troops]')
  const upgrade = () => panel.querySelector('[data-hero-upgrade-all]')

  equipment.update(hero)
  panel.querySelector('[data-hero-tab="army"]').click()
  expect(slot().ariaLabel).toBe('Empty slot #1')
  expect(inspect().disabled).toBe(true)
  expect(manage().disabled).toBe(true)
  expect(upgrade().disabled).toBe(true)
  slot().click()
  expect(slot().ariaPressed).toBe('false')
  expect(command).not.toHaveBeenCalled()
  expect(onManage).not.toHaveBeenCalled()
  expect(onUpgradeAll).not.toHaveBeenCalled()

  equipment.update({
    ...hero,
    armies: [{ id: 21, slots: [{ id: 2, name: 'Archer', count: 4 }] }],
  })
  expect(slot().ariaLabel).toBe('Archer × 4')
  slot().click()
  manage().click()
  inspect().click()
  expect(onManage).toHaveBeenCalledExactlyOnceWith(21, 0)
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)
})
