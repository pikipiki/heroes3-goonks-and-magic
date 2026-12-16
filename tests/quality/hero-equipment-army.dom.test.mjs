import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it('keeps the classic view active across native updates and restores the current army in mobile view', () => {
  const { panel, equipment, command } = setupArmyEquipment()
  const troop = { id: 2, name: 'Archer', count: 10 }
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [troop] }],
  }
  equipment.update(state)
  panel.querySelector('[data-hero-tab="army"]').click()
  panel.querySelector('[data-hero-classic]').click()
  expect(panel.hidden).toBe(true)
  expect(panel.closest('[data-hero-view]').dataset.heroView).toBe('classic')

  equipment.update({
    ...state,
    armies: [{ id: 5, slots: [{ ...troop, count: 7 }] }],
  })
  expect(panel.hidden).toBe(true)
  expect(panel.closest('[data-hero-view]').dataset.heroView).toBe('classic')

  equipment.showMobile()
  expect(panel.hidden).toBe(false)
  expect(panel.closest('[data-hero-view]').dataset.heroView).toBe('mobile')
  expect(
    panel.querySelector('[data-army-slot="0"]').getAttribute('aria-label'),
  ).toBe('Archer × 7')
  expect(command).not.toHaveBeenCalled()
})

it('manages hero army tab, incremental updates, swaps, splits, details and upgrade-all', () => {
  const { panel, equipment, command, notify, onManage, onUpgradeAll } =
    setupArmyEquipment('fr')
  const makeState = (slots) => ({
    mode: 'hero',
    turn: true,
    troopEquipment: { units: [] },
    heroWindow: {
      id: 5,
      name: 'Orrin',
      owned: true,
      slots: [],
      backpack: [],
    },
    armies: [{ id: 5, name: 'Orrin', slots }],
  })
  const pikemen = { id: 1, name: 'Pikeman', count: 10 }
  const archers = { id: 2, name: 'Archer', count: 4 }
  equipment.showArmy()
  equipment.update(makeState([pikemen, archers, null, null, null, null, null]))
  equipment.showArmy()

  panel.querySelector('[data-hero-upgrade-all]').click()
  expect(onUpgradeAll).toHaveBeenCalledWith(5)

  const firstSlot = panel.querySelector('[data-army-slot="0"]')
  firstSlot.focus()
  firstSlot.click()
  panel.querySelector('[data-hero-manage-troops]').click()
  expect(onManage).toHaveBeenCalledWith(5, 0)
  panel.querySelector('[data-hero-army-details]').click()
  expect(command).toHaveBeenCalledWith(41, 5, 0)

  const splitCheck = panel.querySelector('#hero-army-split')
  splitCheck.checked = true
  splitCheck.dispatchEvent(new Event('change', { bubbles: true }))
  panel.querySelector('[data-hero-split-delta="1"]').click()
  panel.querySelector('[data-hero-split-delta="-1"]').click()
  const splitInput = panel.querySelector('#hero-army-split-num')
  splitInput.value = '3'
  splitInput.dispatchEvent(new Event('input', { bubbles: true }))

  panel.querySelector('[data-army-slot="1"]').click()
  expect(notify).toHaveBeenCalledWith(
    'Choisis un emplacement libre pour scinder.',
  )
  panel.querySelector('[data-army-slot="2"]').click()
  expect(command).toHaveBeenCalledWith(11, 5, 0, 5, 2, 3)

  panel.querySelector('[data-army-slot="0"]').click()
  panel.querySelector('[data-army-slot="1"]').click()
  expect(command).toHaveBeenCalledWith(10, 5, 0, 5, 1, 0)

  equipment.update(
    makeState([
      { id: 1, name: 'Pikeman', count: 7 },
      archers,
      { id: 1, name: 'Pikeman', count: 3 },
      null,
      null,
      null,
      null,
    ]),
  )
  const portrait = () =>
    panel.querySelector('[data-army-slot="0"] .hero-army-slot-art')
  const commandsBeforeSelection = command.mock.calls.length
  portrait().click()
  expect(panel.dataset.armySelected).toBe('true')
  portrait().click()
  expect(panel.dataset.armySelected).toBe('false')
  expect(command.mock.calls).toHaveLength(commandsBeforeSelection)
  portrait().click()
  panel.querySelector('[data-hero-army-details]').click()
  expect(command).toHaveBeenCalledWith(41, 5, 0)
  panel.querySelector('[data-hero-troop-equipment]').click()
  panel.querySelector('[data-hero-army-back]').click()
  expect(command).toHaveBeenCalledWith(63)
})

it.each([
  ['en', 'Choose an empty slot to split.'],
  ['fr', 'Choisis un emplacement libre pour scinder.'],
])(
  'waits for native counts when merging and splitting stacks in %s',
  (language, invalidTargetMessage) => {
    const { panel, equipment, command, notify } = setupArmyEquipment(language)
    const archer = { id: 2, name: 'Archer', count: 10 }
    const makeState = (firstCount, secondCount) => ({
      mode: 'hero',
      turn: true,
      heroWindow: { id: 5, name: 'Orrin', owned: true },
      armies: [
        {
          id: 5,
          name: 'Orrin',
          slots: [
            { ...archer, count: firstCount },
            { ...archer, count: secondCount },
            { id: 1, name: 'Pikeman', count: 3 },
          ],
        },
      ],
    })
    const slot = (number) => panel.querySelector(`[data-army-slot="${number}"]`)
    equipment.showArmy()
    equipment.update(makeState(10, 4))
    slot(0).click()
    slot(1).click()
    expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
    expect(slot(1).getAttribute('aria-label')).toBe('Archer × 4')

    command.mockClear()
    equipment.update(makeState(6, 8))
    slot(0).click()
    panel.querySelector('#hero-army-split').click()
    slot(2).click()
    expect(notify).toHaveBeenCalledExactlyOnceWith(invalidTargetMessage)
    expect(command).not.toHaveBeenCalled()
    slot(1).click()
    expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 1, 3)
    expect(slot(1).getAttribute('aria-label')).toBe('Archer × 8')
    equipment.update(makeState(3, 11))
    expect(slot(1).getAttribute('aria-label')).toBe('Archer × 11')
  },
)

it('opens unowned hero-for-hire on skills tab and queues showDeployment from map mode', () => {
  const { panel, equipment, command } = setupArmyEquipment('en')

  equipment.update({ mode: 'map' })
  equipment.showDeployment(2)
  expect(command).toHaveBeenCalledWith(55)

  equipment.update({
    mode: 'hero',
    turn: false,
    heroWindow: {
      id: 9,
      name: 'Hireling',
      owned: false,
      specialty: {
        name: 'Archers',
        description: 'Boosts archers',
        sourceProgression: {
          warMachines: false,
          family: 'Archers',
          attackDefense: 2,
          damage: 3,
          healthPercent: 10,
        },
      },
      slots: [],
      backpack: [],
    },
    armies: [
      {
        id: 9,
        name: 'Hireling',
        slots: [{ id: 1, name: 'Pikeman', count: 5 }],
      },
    ],
  })
  expect(panel.dataset.inventory).toBe('skills')
  expect(panel.textContent).toContain('TUM bonus during combat only')
  panel.querySelector('[data-hero-tab="army"]').click()
  panel.querySelector('[data-army-slot="0"]').click()
  panel.querySelector('[data-army-slot="0"]').click()
  expect(command).toHaveBeenCalledWith(41, 9, 0)
  equipment.showDeployment(0)
})

it('inspects the candidate’s own troops when the native hero record has no ID', () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('fr')
  const candidateArmy = {
    id: 12,
    name: 'Orrin',
    slots: [{ id: 2, name: 'Archer', count: 4 }],
  }
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { name: 'Orrin', owned: false },
    armies: [
      {
        id: 5,
        name: 'Christian',
        slots: [{ id: 1, name: 'Pikeman', count: 10 }],
      },
      candidateArmy,
    ],
  }
  equipment.update(state)
  panel.querySelector('[data-hero-tab="army"]').click()

  const firstSlot = panel.querySelector('[data-army-slot="0"]')
  expect(firstSlot.getAttribute('aria-label')).toBe('Archer × 4')
  firstSlot.click()
  expect(panel.querySelector('#hero-army-split').disabled).toBe(true)
  expect(panel.querySelector('[data-hero-manage-troops]')).toBeNull()
  panel.querySelector('[data-army-slot="1"]').click()
  expect(firstSlot.getAttribute('aria-pressed')).toBe('true')
  expect(command).not.toHaveBeenCalled()
  expect(onManage).not.toHaveBeenCalled()
  expect(onUpgradeAll).not.toHaveBeenCalled()

  firstSlot.querySelector('.hero-army-slot-art').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 12, 0)
})

it('splits the named hero’s army when an older native snapshot omits the hero ID', () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment()
  equipment.showArmy()
  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { name: 'Orrin', owned: true },
    armies: [
      {
        id: 5,
        name: 'Christian',
        slots: [{ id: 1, name: 'Piquier', count: 2 }],
      },
      { id: 12, name: 'Orrin', slots: [{ id: 2, name: 'Archer', count: 10 }] },
    ],
  })

  panel.querySelector('[data-hero-upgrade-all]').click()
  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(12)
  panel.querySelector('[data-army-slot="0"]').click()
  panel.querySelector('[data-hero-manage-troops]').click()
  expect(onManage).toHaveBeenCalledExactlyOnceWith(12, 0)
  panel.querySelector('#hero-army-split').click()
  panel.querySelector('[data-hero-split-delta="1"]').click()
  const quantity = panel.querySelector('#hero-army-split-num')
  expect(quantity.value).toBe('6')
  quantity.value = '7'
  quantity.dispatchEvent(new Event('input', { bubbles: true }))
  panel.querySelector('[data-army-slot="1"]').click()

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 12, 0, 12, 1, 7)
})

it('preserves the valid split quantity across invalid edits and stops splitting when the turn ends', () => {
  const { panel, equipment, command, onManage } = setupArmyEquipment()
  const state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 21, name: 'Orrin', owned: true },
    armies: [
      {
        id: 21,
        name: 'Orrin',
        slots: [
          { id: 1, name: 'Pikeman', count: 10 },
          { id: 2, name: 'Archer', count: 1 },
          null,
        ],
      },
    ],
  }
  const slot = (number) => panel.querySelector(`[data-army-slot="${number}"]`)
  const split = () => panel.querySelector('#hero-army-split')
  equipment.showArmy()
  equipment.update(state)
  slot(0).click()
  split().click()
  const amount = panel.querySelector('#hero-army-split-num')
  for (const value of ['3', '0', '2.5', '10', '']) {
    amount.value = value
    amount.dispatchEvent(new Event('input', { bubbles: true }))
  }
  slot(2).click()
  expect(command).toHaveBeenCalledExactlyOnceWith(11, 21, 0, 21, 2, 3)

  command.mockClear()
  equipment.update({ ...state, turn: false })
  slot(0).click()
  slot(1).click()
  expect(slot(1).getAttribute('aria-pressed')).toBe('true')
  expect(split().disabled).toBe(true)
  expect(panel.querySelector('[data-hero-manage-troops]').disabled).toBe(true)
  expect(onManage).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  panel.querySelector('[data-hero-army-details]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 1)
})
