import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it('restores each tab’s scroll position after refreshing a hero’s army', () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
    armies: [{ id: 21, slots: [{ id: 2, name: 'Archer', count: 4 }] }],
  }
  const grid = () => panel.querySelector('.hero-equipment-grid')
  const tab = (name) => panel.querySelector(`[data-hero-tab="${name}"]`).click()

  equipment.update(state)
  tab('backpack')
  grid().scrollTop = 42
  tab('army')
  const originalArmyGrid = grid()
  originalArmyGrid.scrollTop = 73
  const receipt = structuredClone(state)
  receipt.armies[0].slots[0].count = 3
  equipment.update(receipt)
  expect(grid()).toBe(originalArmyGrid)
  expect(grid().scrollTop).toBe(73)
  expect(grid().querySelector('[data-army-slot="0"]').ariaLabel).toBe(
    'Archer × 3',
  )

  tab('backpack')
  expect(grid().scrollTop).toBe(42)
  tab('army')
  expect(grid().scrollTop).toBe(73)
  expect(command).not.toHaveBeenCalled()
})
