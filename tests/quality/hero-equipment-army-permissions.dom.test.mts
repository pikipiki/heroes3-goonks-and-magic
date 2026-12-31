import '@testing-library/jest-dom/vitest'
import { expect, it } from 'vitest'
import { screen } from 'storybook/test'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'

const armyTab = /^(?:Army|Armée) · /u
const detailsButton = /(?:Details|Fiche)$/u
const manageButton = /^(?:Manage troop|Gérer la troupe)$/u
const upgradeButton = /^(?:Upgrade all|Tout améliorer)$/u

const armySlots = () =>
  screen.getAllByRole('button', { name: / × |Empty slot|Emplacement libre/u })

it.each<'en' | 'fr'>(['en', 'fr'])(
  'keeps army inspection available while native ownership or turn prevents changes in %s',
  async (language) => {
    const { panel, equipment, command, onManage, onUpgradeAll } =
      setupArmyEquipment(language)

    const makeState = (
      owned: boolean,
      turn: boolean,
      slots: (typeof pikeman)[],
    ) => ({
      mode: 'hero',
      turn,
      heroWindow: { id: 5, name: 'Orrin', owned },
      armies: [{ id: 5, name: 'Orrin', slots }],
    })

    const pikeman = { id: 1, name: 'Pikeman', count: 1 }
    const archer = { id: 2, name: 'Archer', count: 4 }
    const player = playerControls(panel)

    const slot = (number: number) => required(armySlots()[number], 'army slot')

    const split = () =>
      screen.getByRole<HTMLInputElement>('checkbox', {
        name: /^(?:Split|Scinder)$/u,
      })

    const manage = () => player.findButton(manageButton)

    const inspect = () => player.button(detailsButton)

    equipment.update(makeState(false, true, [pikeman, archer]))
    await player.press(armyTab)
    await player.user.click(slot(0))

    expect(manage()).toBeNull()
    expect(split().disabled).toBe(true)
    expect(inspect().disabled).toBe(false)

    await player.user.click(inspect())

    expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 0)

    command.mockClear()

    equipment.update(makeState(true, false, [pikeman, archer]))

    expect(slot(0).getAttribute('aria-pressed')).toBe('true')

    const readOnlyControl = manage()

    if (readOnlyControl === null) {
      throw new Error('Missing management button')
    }

    expect(readOnlyControl.disabled).toBe(true)
    expect(split().disabled).toBe(true)

    await player.user.click(slot(1))

    expect(inspect().disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()
    expect(onManage).not.toHaveBeenCalled()
    expect(onUpgradeAll).not.toHaveBeenCalled()

    equipment.update(makeState(true, true, [pikeman, archer]))

    const ownedControl = manage()

    if (ownedControl === null) {
      throw new Error('Missing management button')
    }

    expect(ownedControl.disabled).toBe(false)
    expect(split().disabled).toBe(false)

    await player.user.click(required(manage(), 'management button'))

    expect(onManage).toHaveBeenCalledExactlyOnceWith(5, 1)

    const oldManage = required(manage(), 'previous management button')

    expect(document.activeElement).toBe(oldManage)

    await player.user.click(slot(1))
    await player.user.click(slot(1))
    equipment.update(makeState(false, true, [pikeman, archer]))

    expect(manage()).toBeNull()
    expect(oldManage.isConnected).toBe(false)
    expect(document.activeElement).toBe(slot(1))
    expect(inspect().disabled).toBe(false)
    expect(player.findButton('Classic')).toBeNull()

    await player.user.click(oldManage)

    expect(onManage).toHaveBeenCalledTimes(1)

    equipment.update(makeState(true, true, []))

    expect(inspect().disabled).toBe(true)

    const emptyControl = manage()

    if (emptyControl === null) {
      throw new Error('Missing management button')
    }

    expect(emptyControl.disabled).toBe(true)
    expect(split().disabled).toBe(true)
    expect(slot(1)).toHaveAccessibleName(
      language === 'fr' ? 'Emplacement libre #2' : 'Empty slot #2',
    )
  },
)

it('waits for the native army before offering inspection and troop management', async () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('en')
  const hero = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
  }

  equipment.update(hero)

  const player = playerControls(panel)

  await player.press(armyTab)

  const [firstSlot] = armySlots()

  if (firstSlot === undefined) {
    throw new Error('Missing army slot')
  }

  const inspect = player.button(detailsButton)
  const manage = player.button(manageButton)
  const upgrade = player.button(upgradeButton)

  await player.user.click(firstSlot)

  expect(firstSlot).toHaveAccessibleName('Empty slot #1')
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

  expect(firstSlot).toHaveAccessibleName('Pikeman × 10')
  expect(firstSlot.getAttribute('aria-pressed')).toBe('false')

  await player.user.click(firstSlot)
  await player.user.click(manage)
  await player.user.click(upgrade)
  await player.user.click(inspect)

  expect(onManage).toHaveBeenCalledExactlyOnceWith(5, 0)
  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(5)
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 0)
})

it('moves a selected troop into a free slot in the owned army', async () => {
  const { panel, equipment, command } = setupArmyEquipment('en')

  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count: 10 }] }],
  })

  const player = playerControls(panel)

  await player.press(armyTab)

  const [source, destination] = armySlots()

  if (source === undefined || destination === undefined) {
    throw new Error('Missing army slot')
  }

  await player.user.click(source)
  await player.user.click(destination)

  expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
  expect(source).toHaveAccessibleName('Empty slot #1')
  expect(destination).toHaveAccessibleName('Pikeman × 10')
})

it('restores the original army after an unchanged native response rejects a move', async () => {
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

  const player = playerControls(panel)

  await player.press(armyTab)

  const [source, destination] = armySlots()

  if (source === undefined || destination === undefined) {
    throw new Error('Missing army slot')
  }

  await player.user.click(source)
  await player.user.click(destination)

  expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
  expect(source).toHaveAccessibleName('Archer × 6')
  expect(destination).toHaveAccessibleName('Pikeman × 10')

  equipment.update(structuredClone(initial))

  expect(source).toHaveAccessibleName('Pikeman × 10')
  expect(destination).toHaveAccessibleName('Archer × 6')
  expect(order).toEqual(initial)
})

it('shows empty army slots while waiting for the hero record', async () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const snapshot = { mode: 'hero', turn: true }

  equipment.update(snapshot)

  const player = playerControls(panel)

  await player.press(armyTab)

  const [slot] = armySlots()

  if (slot === undefined) {
    throw new Error('Missing army slot')
  }

  await player.user.click(slot)

  expect(slot).toHaveAccessibleName('Empty slot #1')
  expect(slot.ariaPressed).toBe('false')
  expect(command).not.toHaveBeenCalled()

  equipment.update({
    ...snapshot,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count: 10 }] }],
  })

  const [readySlot] = armySlots()

  if (readySlot === undefined) {
    throw new Error('Missing army slot')
  }

  expect(readySlot).toHaveAccessibleName('Pikeman × 10')
  expect(readySlot.ariaPressed).toBe('false')
})
