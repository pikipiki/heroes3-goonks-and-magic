import { expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'

const single = { id: 2, name: 'Archer', count: 1 }

it('mounts split controls only while enabled and keeps keyboard focus on the toggle', () => {
  const { panel, equipment, command, tab } = mountEquipment('en')
  const toggle = () => panel.querySelector('#hero-army-split')
  const quantity = () => panel.querySelector('#hero-army-split-num')
  equipment.update(armyState([pikemen, single]))
  tab('army')
  expect(quantity()).toBeNull()
  panel.querySelector('[data-army-slot="0"]').click()
  toggle().focus()
  toggle().click()
  expect(document.activeElement).toBe(toggle())
  expect(quantity().value).toBe('5')

  equipment.update({ mode: 'creature' })
  expect(quantity()).toBeNull()
  equipment.update(armyState([pikemen, single]))
  expect(quantity().value).toBe('5')
  toggle().focus()
  toggle().click()
  expect(document.activeElement).toBe(toggle())
  expect(quantity()).toBeNull()
  toggle().click()
  expect(quantity().value).toBe('5')
  panel.querySelector('[data-army-slot="2"]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 2, 5)
  expect(quantity()).toBeNull()
})

it('keeps focus and split quantity when the army is rebuilt in French', () => {
  const { panel, equipment, command, tab } = mountEquipment('en')
  const selectedSlot = () => panel.querySelector('[data-army-slot="0"]')
  const splitAmount = () => panel.querySelector('#hero-army-split-num')
  const initial = armyState([pikemen, single])
  equipment.update(initial)
  tab('army')
  selectedSlot().click()
  panel.querySelector('#hero-army-split').click()
  splitAmount().value = '3'
  splitAmount().dispatchEvent(new Event('input', { bubbles: true }))
  selectedSlot().focus()

  localeSession.language = 'fr'
  equipment.update({
    ...initial,
    heroWindow: { ...initial.heroWindow, mana: 6 },
  })

  expect(panel.querySelector('[data-hero-manage-troops]').textContent).toBe(
    'Gérer la troupe',
  )
  expect(panel.querySelector('#hero-army-split').checked).toBe(true)
  expect(document.activeElement).toBe(selectedSlot())
  expect(splitAmount().value).toBe('3')
  panel.querySelector('[data-army-slot="2"]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 2, 3)
})

it('updates army slots in place and keeps troop management on the selection', () => {
  const onManage = vi.fn()
  const view = mountEquipment('en', { onManage })
  view.equipment.update(
    armyState([pikemen, single], {
      slots: [{ slot: 0, name: 'Helm', description: 'Knowledge +2' }],
    }),
  )
  view.panel.querySelector('[data-hero-slot="0"]').click()
  expect(
    view.panel.querySelector('.hero-artifact-description').textContent,
  ).toBe('Knowledge +2')
  view.tab('army')
  view.panel.querySelector('[data-army-slot="1"]').click()
  view.equipment.update(armyState([pikemen, single, null]))
  view.equipment.update(armyState([null, single, pikemen]))
  expect(view.panel.querySelector('.hero-artifact-detail')).toBeNull()
  expect(
    view.panel.querySelector('[data-army-slot="0"]').getAttribute('aria-label'),
  ).toBe('Empty slot #1')
  expect(
    view.panel.querySelector('[data-army-slot="2"]').getAttribute('aria-label'),
  ).toBe('Pikeman × 10')
  expect(view.panel.querySelector('.hero-army-help').textContent).toBe(
    'Hero army (7 slots): tap a unit to split or view animated details.',
  )
  const archerSlot = view.panel.querySelector('[data-army-slot="1"]')
  const manageTroopButton = view.panel.querySelector(
    '[data-hero-manage-troops]',
  )
  expect(archerSlot.getAttribute('aria-pressed')).toBe('true')
  expect(manageTroopButton.disabled).toBe(false)
  manageTroopButton.click()
  expect(onManage).toHaveBeenCalledExactlyOnceWith(5, 1)
  view.panel.querySelector('[data-army-slot="2"]').click()
  view.equipment.update(armyState([null, single, { ...pikemen, count: 9 }]))
  view.panel.querySelector('[data-army-slot="0"]').click()
  view.equipment.update(armyState([null, single, pikemen], { owned: false }))
  view.equipment.update(armyState([], { owned: false }))
  expect(view.panel.querySelector('[data-hero-upgrade-all]').disabled).toBe(
    true,
  )
})

it('keeps focus and clears the French controls when a selected troop disappears', () => {
  const { panel, equipment, command, tab } = mountEquipment('fr')
  equipment.update(armyState([pikemen, single]))
  tab('army')
  const slot = panel.querySelector('[data-army-slot="0"]')
  const split = panel.querySelector('#hero-army-split')
  const inspect = panel.querySelector('[data-hero-army-details]')
  slot.click()
  slot.focus()
  expect(inspect.disabled).toBe(false)

  equipment.update(armyState([null, single]))

  expect(document.activeElement).toBe(slot)
  expect(slot.getAttribute('aria-label')).toBe('Emplacement libre #1')
  expect(inspect.disabled).toBe(true)
  expect(split.disabled).toBe(true)
  expect(panel.querySelector('[data-hero-manage-troops]').disabled).toBe(true)
  inspect.click()
  expect(command).not.toHaveBeenCalled()

  const remaining = panel.querySelector('[data-army-slot="1"]')
  remaining.click()
  expect(command).not.toHaveBeenCalled()
  expect(remaining.getAttribute('aria-pressed')).toBe('true')
  inspect.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 1)
})

it.each([
  { remainingCount: 1, focusedQuantity: true },
  { remainingCount: 0, focusedQuantity: true },
  { remainingCount: 1, focusedQuantity: false },
])(
  'ends the split at $remainingCount creatures with quantity focus $focusedQuantity',
  ({ remainingCount, focusedQuantity }) => {
    const { panel, equipment, command, tab } = mountEquipment('en')
    const source = () => panel.querySelector('[data-army-slot="0"]')
    const split = () => panel.querySelector('#hero-army-split')
    const quantity = () => panel.querySelector('#hero-army-split-num')

    equipment.update(armyState([pikemen, single]))
    tab('army')
    source().click()
    split().click()
    expect(quantity().value).toBe('5')
    const upgrade = panel.querySelector('[data-hero-upgrade-all]')
    const focusOrigin = focusedQuantity ? quantity() : upgrade
    focusOrigin.focus()
    expect(document.activeElement).toBe(focusOrigin)
    quantity().value = '3'
    quantity().dispatchEvent(new Event('input', { bubbles: true }))

    const remaining = remainingCount
      ? { ...pikemen, count: remainingCount }
      : null
    equipment.update(armyState([remaining, single]))
    expect(split().checked).toBe(false)
    expect(split().disabled).toBe(true)
    expect(quantity()).toBeNull()
    expect(document.activeElement).toBe(focusedQuantity ? source() : upgrade)
    expect(command).not.toHaveBeenCalled()

    equipment.update(armyState([pikemen, single]))
    expect(quantity()).toBeNull()
    if (!remainingCount) {
      expect(split().disabled).toBe(true)
      source().click()
    }
    expect(split().disabled).toBe(false)
    split().click()
    expect(quantity().value).toBe('5')
  },
)

it('prefers the native hero ID when another army has the same name', () => {
  const onManage = vi.fn()
  const onUpgradeAll = vi.fn()
  const { panel, equipment, command } = mountEquipment('en', {
    onManage,
    onUpgradeAll,
  })
  equipment.showArmy()
  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { id: 12, name: 'Orrin', owned: true },
    armies: [
      { id: 5, name: 'Orrin', slots: [{ id: 1, name: 'Pikeman', count: 2 }] },
      { id: 12, name: 'Orrin', slots: [{ id: 2, name: 'Archer', count: 4 }] },
    ],
  })

  const slot = panel.querySelector('[data-army-slot="0"]')
  expect(slot.getAttribute('aria-label')).toBe('Archer × 4')
  panel.querySelector('[data-hero-upgrade-all]').click()
  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(12)
  slot.click()
  panel.querySelector('[data-hero-manage-troops]').click()
  expect(onManage).toHaveBeenCalledExactlyOnceWith(12, 0)
  panel.querySelector('[data-hero-army-details]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 12, 0)
})

it('matches a legacy hero snapshot by name and keeps inspection on that army', () => {
  const { panel, equipment, command, tab } = mountEquipment('en')
  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { name: 'Orrin', owned: true, slots: [] },
    armies: [
      { id: 8, name: 'Garrison', slots: [pikemen] },
      { id: 12, name: 'Orrin', slots: [single] },
    ],
  })
  tab('army')
  const slot = panel.querySelector('[data-army-slot="0"]')
  expect(slot.getAttribute('aria-label')).toBe('Archer × 1')
  slot.click()
  panel.querySelector('[data-hero-army-details]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 12, 0)
})

it('keeps creature inspection available when the turn ends during a selection', () => {
  const onManage = vi.fn()
  const { panel, equipment, command, tab } = mountEquipment('fr', { onManage })
  const currentArmy = armyState([pikemen, single])
  equipment.update(currentArmy)
  tab('army')
  const slot = panel.querySelector('[data-army-slot="0"]')
  const split = panel.querySelector('#hero-army-split')
  const manage = panel.querySelector('[data-hero-manage-troops]')
  const inspect = panel.querySelector('[data-hero-army-details]')
  slot.click()
  expect(split.disabled).toBe(false)
  expect(manage.disabled).toBe(false)

  equipment.update({ ...currentArmy, turn: false })
  expect(slot.getAttribute('aria-pressed')).toBe('true')
  expect(split.disabled).toBe(true)
  expect(manage.disabled).toBe(true)
  expect(inspect.disabled).toBe(false)
  manage.click()
  inspect.click()
  expect(onManage).not.toHaveBeenCalled()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 0)
})

it.each([
  ['en', 'Troop items', 'Troop equipment', 'Confirm equipment'],
  [
    'fr',
    'Objets de troupe',
    'Équipement des troupes',
    'Confirmer l’équipement',
  ],
])(
  'opens equipment for the selected troop and waits for the engine in %s',
  (language, openLabel, title, confirmLabel) => {
    const view = mountEquipment(language)
    const archer = { slot: 2, id: 2, name: 'Archer', count: 10 }
    const banner = { id: 13, name: 'Banner', backpackSlot: 22, allowed: true }
    const infantry = { slot: 0, id: 1, name: 'Pikeman', count: 20 }
    const troop = { ...archer, inventory: [banner] }
    const state = {
      mode: 'hero',
      turn: true,
      heroWindow: { id: 7, name: 'Orrin', owned: true },
      armies: [{ id: 7, slots: [infantry, null, archer] }],
      troopEquipment: { heroId: 7, canAct: true, troops: [infantry, troop] },
    }
    view.equipment.update(state)
    view.tab('army')
    const selectedSlot = () => view.panel.querySelector('[data-army-slot="2"]')
    selectedSlot().click()
    const open = view.panel.querySelector('[data-hero-troop-equipment]')
    expect(open.textContent).toBe(openLabel)
    open.click()

    const equipment = view.root.querySelector('.troop-equipment-page')
    const confirm = equipment.querySelector('[data-troop-confirm]')
    expect(equipment.isConnected).toBe(true)
    expect(equipment.querySelector('h2').textContent).toBe(title)
    expect(equipment.querySelector('[data-troop-select]').value).toBe('2')
    expect(view.equipment.paint(document.createElement('canvas'))).toBe(true)
    expect(confirm.disabled).toBe(true)
    equipment.querySelector('[data-troop-item="13"]').click()
    expect(confirm.textContent).toBe(confirmLabel)
    confirm.click()
    confirm.click()
    expect(view.command.mock.calls).toEqual([[101, 7, 2, 22, 13, -1]])
    expect(confirm.disabled).toBe(true)

    view.equipment.update({
      ...state,
      troopEquipment: {
        ...state.troopEquipment,
        troops: [infantry, { ...troop, equipped: banner, inventory: [] }],
      },
    })
    const equipped = equipment.querySelector('.troop-current strong')
    expect(equipped.textContent).toBe('Banner')
    equipment.querySelector('[data-troop-back]').click()
    expect(equipment.isConnected).toBe(false)
    expect(document.activeElement).toBe(open)
    expect(selectedSlot().getAttribute('aria-pressed')).toBe('true')
  },
)
