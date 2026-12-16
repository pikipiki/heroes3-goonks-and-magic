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
  const confirm = () => panel.querySelector('[data-hero-confirm-move]')
  expect(confirm().disabled).toBe(true)
  allowed.click()
  expect(command).not.toHaveBeenCalled()
  expect(confirm().disabled).toBe(false)
  expect(panel.querySelector('[data-hero-slot="0"]').ariaPressed).toBe('true')
  confirm().click()
  expect(panel.querySelector('.hero-artifact-actions')).toBeNull()
  expect(panel.querySelector('.hero-artifact-description').textContent).toBe(
    'Moving artefact…',
  )
  panel.querySelector('[data-hero-slot="0"]').click()
  expect(panel.querySelector('.hero-artifact-actions')).toBeNull()
  expect(command).toHaveBeenCalledExactlyOnceWith(62, 0)

  equipment.update(snapshot)
  expect(panel.querySelector('.hero-artifact-actions')).toBeNull()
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
  expect(command).not.toHaveBeenCalled()
  panel.querySelector('[data-hero-confirm-move]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(62, 1)
})

it.each([
  ['fr', 'Destination : Sac à dos 1 · Anneau', 'Annuler'],
  ['en', 'Destination: Backpack 1 · Anneau', 'Cancel'],
])(
  'previews an occupied destination and cancels in %s',
  (language, details, cancelLabel) => {
    const { panel, equipment, command } = setupArmyEquipment(language)
    const backpack = [{ slot: 19, name: 'Anneau', allowed: true }]
    const snapshot = {
      mode: 'hero',
      turn: true,
      heroWindow: { id: 5, picked: { name: 'Ring' }, backpack },
    }
    const confirm = () => panel.querySelector('[data-hero-confirm-move]')
    const choose = () => panel.querySelector('[data-hero-slot="19"]').click()
    equipment.update(snapshot)
    panel.querySelector('[data-hero-tab="backpack"]').click()
    choose()
    expect(panel.querySelector('.hero-artifact-description').textContent).toBe(
      details,
    )
    equipment.update({
      ...snapshot,
      heroWindow: { ...snapshot.heroWindow, name: 'Orrin' },
    })
    expect(confirm().disabled).toBe(false)
    equipment.update({ ...snapshot, turn: false })
    expect(confirm().disabled).toBe(true)
    confirm().disabled = false
    confirm().click()
    expect(command).not.toHaveBeenCalled()

    equipment.update(snapshot)
    expect(confirm().disabled).toBe(true)
    choose()
    const cancel = panel.querySelector('[data-hero-cancel]')
    expect(cancel.textContent).toBe(cancelLabel)
    cancel.click()
    expect(command).toHaveBeenCalledExactlyOnceWith(64)
    expect(confirm().disabled).toBe(true)
    choose()
    confirm().click()
    expect(panel.querySelector('.hero-artifact-actions')).toBeNull()
    expect(panel.querySelector('.hero-artifact-description').textContent).toBe(
      language === 'fr' ? 'Déplacement en cours…' : 'Moving artefact…',
    )
  },
)
