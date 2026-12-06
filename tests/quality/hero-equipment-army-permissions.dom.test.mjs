import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it.each(['en', 'fr'])(
  'keeps army inspection available while native ownership or turn prevents changes in %s',
  (language) => {
    const { panel, equipment, command, onManage, onUpgradeAll } =
      setupArmyEquipment(language)
    const makeState = (owned, turn, slots) => ({
      mode: 'hero',
      turn,
      heroWindow: { id: 5, name: 'Orrin', owned },
      armies: [{ id: 5, name: 'Orrin', slots }],
    })
    const pikeman = { id: 1, name: 'Pikeman', count: 1 }
    const archer = { id: 2, name: 'Archer', count: 4 }
    const slot = (number) => panel.querySelector(`[data-army-slot="${number}"]`)
    const split = () => panel.querySelector('#hero-army-split')
    const manage = () => panel.querySelector('[data-hero-manage-troops]')
    const inspect = () => panel.querySelector('[data-hero-army-details]')

    equipment.update(makeState(false, true, [pikeman, archer]))
    panel.querySelector('[data-hero-tab=army]').click()
    slot(0).click()
    expect(manage()).toBeNull()
    expect(split().disabled).toBe(true)
    expect(inspect().disabled).toBe(false)
    inspect().click()
    expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 0)
    command.mockClear()

    equipment.update(makeState(true, false, [pikeman, archer]))
    expect(slot(0).getAttribute('aria-pressed')).toBe('true')
    expect(manage().disabled).toBe(true)
    expect(split().disabled).toBe(true)
    slot(1).click()
    expect(inspect().disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()
    expect(onManage).not.toHaveBeenCalled()
    expect(onUpgradeAll).not.toHaveBeenCalled()

    equipment.update(makeState(true, true, [pikeman, archer]))
    expect(manage().disabled).toBe(false)
    expect(split().disabled).toBe(false)
    manage().click()
    expect(onManage).toHaveBeenCalledExactlyOnceWith(5, 1)

    const oldManage = manage()
    slot(1).focus()
    equipment.update(makeState(false, true, [pikeman, archer]))
    expect(manage()).toBeNull()
    expect(oldManage.isConnected).toBe(false)
    expect(document.activeElement).toBe(slot(1))
    expect(inspect().disabled).toBe(false)
    expect(panel.querySelector('[data-hero-classic]')).toBeNull()
    oldManage.click()
    expect(onManage).toHaveBeenCalledTimes(1)

    equipment.update(makeState(true, true, []))
    expect(inspect().disabled).toBe(true)
    expect(manage().disabled).toBe(true)
    expect(split().disabled).toBe(true)
    expect(slot(1).getAttribute('aria-label')).toBe(
      language === 'fr' ? 'Emplacement libre #2' : 'Empty slot #2',
    )
  },
)

it('waits for the native army before offering inspection and troop management', () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('en')
  const hero = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
  }
  equipment.update(hero)
  panel.querySelector('[data-hero-tab="army"]').click()
  const firstSlot = panel.querySelector('[data-army-slot="0"]')
  const inspect = panel.querySelector('[data-hero-army-details]')
  const manage = panel.querySelector('[data-hero-manage-troops]')
  const upgrade = panel.querySelector('[data-hero-upgrade-all]')

  firstSlot.click()
  expect(firstSlot.getAttribute('aria-label')).toBe('Empty slot #1')
  expect(firstSlot.getAttribute('aria-pressed')).toBe('false')
  expect([inspect.disabled, manage.disabled, upgrade.disabled]).toEqual([
    true,
    true,
    true,
  ])
  expect(command).not.toHaveBeenCalled()

  equipment.update({
    ...hero,
    armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count: 10 }] }],
  })
  expect(firstSlot.getAttribute('aria-label')).toBe('Pikeman × 10')
  expect(firstSlot.getAttribute('aria-pressed')).toBe('false')
  firstSlot.click()
  manage.click()
  upgrade.click()
  inspect.click()
  expect(onManage).toHaveBeenCalledExactlyOnceWith(5, 0)
  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(5)
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 0)
})

it('moves a selected troop into a free slot in the owned army', () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count: 10 }] }],
  })
  panel.querySelector('[data-hero-tab="army"]').click()
  const source = panel.querySelector('[data-army-slot="0"]')
  const destination = panel.querySelector('[data-army-slot="1"]')
  source.click()
  destination.click()

  expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
  expect(source.getAttribute('aria-label')).toBe('Empty slot #1')
  expect(destination.getAttribute('aria-label')).toBe('Pikeman × 10')
})

it('restores the original army after an unchanged native response rejects a move', () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const pikeman = { id: 1, name: 'Pikeman', count: 10 }
  const archer = { id: 2, name: 'Archer', count: 6 }
  const initial = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [
      { id: 5, slots: [pikeman, archer] },
      { id: 8, slots: [] },
    ],
  }
  const order = structuredClone(initial)
  equipment.update(order)
  panel.querySelector('[data-hero-tab="army"]').click()
  const source = panel.querySelector('[data-army-slot="0"]')
  const destination = panel.querySelector('[data-army-slot="1"]')
  source.click()
  destination.click()

  expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
  expect(source.ariaLabel).toBe('Archer × 6')
  expect(destination.ariaLabel).toBe('Pikeman × 10')

  equipment.update(structuredClone(initial))
  expect(source.ariaLabel).toBe('Pikeman × 10')
  expect(destination.ariaLabel).toBe('Archer × 6')
  expect(order).toEqual(initial)
})

it('shows empty army slots while waiting for the hero record', () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const snapshot = { mode: 'hero', turn: true }
  equipment.update(snapshot)
  panel.querySelector('[data-hero-tab="army"]').click()
  const slot = panel.querySelector('[data-army-slot="0"]')
  slot.click()
  expect(slot.ariaLabel).toBe('Empty slot #1')
  expect(slot.ariaPressed).toBe('false')
  expect(command).not.toHaveBeenCalled()

  equipment.update({
    ...snapshot,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count: 10 }] }],
  })
  const readySlot = panel.querySelector('[data-army-slot="0"]')
  expect(readySlot.ariaLabel).toBe('Pikeman × 10')
  expect(readySlot.ariaPressed).toBe('false')
})
