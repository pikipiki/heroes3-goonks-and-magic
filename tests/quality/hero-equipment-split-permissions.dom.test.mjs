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
