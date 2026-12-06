import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it('allows moving a picked artefact only to an allowed slot and keeps an absent backpack empty', () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const hero = {
    id: 5,
    name: 'Orrin',
    owned: true,
    slots: [
      { slot: 0, name: '', allowed: true },
      { slot: 1, name: '', allowed: false },
    ],
  }
  const snapshot = { mode: 'hero', turn: true, heroWindow: hero }
  equipment.update({
    ...snapshot,
    heroWindow: { ...hero, picked: { id: 2, name: 'Helm' } },
  })
  const allowed = panel.querySelector('[data-hero-slot="0"]')
  const blocked = panel.querySelector('[data-hero-slot="1"]')
  expect(allowed.disabled).toBe(false)
  expect(allowed.classList.contains('can-receive')).toBe(true)
  expect(blocked.disabled).toBe(true)
  blocked.click()
  expect(command).not.toHaveBeenCalled()
  allowed.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(62, 0)

  equipment.update(snapshot)
  panel.querySelector('[data-hero-tab="backpack"]').click()
  expect(
    panel.querySelector('.hero-equipment-grid').getAttribute('aria-label'),
  ).toBe('Backpack artefacts')
  expect(
    panel.querySelector('[data-hero-tab="backpack"]').textContent,
  ).toContain('Backpack · 0')
  expect(panel.querySelector('[data-hero-slot]')).toBeNull()
  expect(command).toHaveBeenCalledOnce()
})

it('renders only native equipment positions with integer slot identifiers', () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const hero = {
    id: 5,
    name: 'Orrin',
    picked: { id: 2, name: 'Helm' },
    slots: [
      { slot: 0.5, name: '', allowed: true },
      { slot: 1, name: '', allowed: true },
    ],
  }

  equipment.update({ mode: 'hero', turn: true, heroWindow: hero })
  expect(panel.querySelector('[data-hero-slot="0.5"]')).toBeNull()
  const shoulders = panel.querySelector('[data-hero-slot="1"]')
  expect(shoulders.ariaLabel).toBe('Shoulders: Empty')
  shoulders.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(62, 1)
})
