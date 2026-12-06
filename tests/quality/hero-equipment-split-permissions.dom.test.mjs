import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it.each([
  { reason: 'the turn ends', turn: false, owned: true },
  { reason: 'the hero becomes unowned', turn: true, owned: false },
])('disarms splitting when $reason', ({ turn, owned }) => {
  const { panel, equipment, command } = setupArmyEquipment()
  const ready = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Piquier', count: 8 }, null] }],
  }
  const troop = () => panel.querySelector('[data-army-slot="0"]')
  const split = () => panel.querySelector('#hero-army-split')
  const quantity = () => panel.querySelector('#hero-army-split-num')

  equipment.update(ready)
  panel.querySelector('[data-hero-tab="army"]').click()
  troop().click()
  split().click()
  expect(split().checked).toBe(true)
  quantity().focus()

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
  split().click()
  expect(quantity().value).toBe('4')
})

it('waits for the native army after splitting into a matching stack', () => {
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
  const slot = (index) => panel.querySelector(`[data-army-slot="${index}"]`)
  equipment.update(ready)
  panel.querySelector('[data-hero-tab="army"]').click()
  slot(0).click()
  panel.querySelector('#hero-army-split').click()

  const quantity = panel.querySelector('#hero-army-split-num')
  quantity.value = '3'
  quantity.dispatchEvent(new Event('input', { bubbles: true }))
  quantity.dispatchEvent(new Event('change', { bubbles: true }))
  expect(command).not.toHaveBeenCalled()
  slot(1).click()

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 1, 3)
  expect(slot(0).getAttribute('aria-label')).toBe('Piquier × 8')
  expect(slot(1).getAttribute('aria-label')).toBe('Piquier × 2')
  expect(panel.querySelector('#hero-army-split-num')).toBeNull()

  const receipt = structuredClone(ready)
  receipt.armies[0].slots[0].count = 5
  receipt.armies[0].slots[1].count = 5
  equipment.update(receipt)
  expect(slot(0).getAttribute('aria-label')).toBe('Piquier × 5')
  expect(slot(1).getAttribute('aria-label')).toBe('Piquier × 5')
})

it('merges equal troop types without swapping their provisional counts', () => {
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
  const slot = (index) => panel.querySelector(`[data-army-slot="${index}"]`)
  equipment.update(army)
  panel.querySelector('[data-hero-tab="army"]').click()
  slot(0).click()
  slot(1).click()

  expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
  expect(slot(0).getAttribute('aria-label')).toBe('Piquier × 8')
  expect(slot(1).getAttribute('aria-label')).toBe('Piquier × 2')

  equipment.update({
    ...army,
    armies: [{ id: 5, slots: [null, { ...pikeman, count: 10 }] }],
  })
  expect(slot(0).getAttribute('aria-label')).toBe('Emplacement libre #1')
  expect(slot(1).getAttribute('aria-label')).toBe('Piquier × 10')
})
