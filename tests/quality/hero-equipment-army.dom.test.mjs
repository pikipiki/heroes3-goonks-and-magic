import '@testing-library/jest-dom/vitest'
import { heroArmySlotName } from './hero-army-test-names.mts'
import { screen, userEvent, within } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  armySlots,
  pasteQuantity,
  quantity,
  setupArmyEquipment,
  splitToggle,
} from './hero-equipment-army-fixtures.mjs'
import { armyState } from './hero-equipment-variant-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const button = (name) => screen.getByRole('button', { name })

const press = (name) => userEvent.click(button(name))

const heroSheet = () => screen.getByRole('region', { name: 'Hero equipment' })

const chooseManagement = () =>
  playerControls(heroSheet()).choose(
    heroSheet(),
    /^(?:Manage troop|Gérer la troupe)$/u,
  )

const openArmy = () => press(/^(?:Army|Armée) · /u)

it('keeps the classic view active across native updates and restores the current army in mobile view', async () => {
  const { panel, equipment, command } = setupArmyEquipment()
  const troop = { id: 2, name: 'Archer', count: 10 }
  const state = armyState([troop], { owned: true })

  equipment.update(state)

  const { dataset } = panel.closest('main')

  await openArmy()
  await press('Classic')

  expect(panel.isConnected).toBe(false)
  expect(dataset.heroView).toBe('classic')

  equipment.update({
    ...state,
    armies: [{ id: 5, slots: [{ ...troop, count: 7 }] }],
  })

  expect(panel.isConnected).toBe(false)
  expect(dataset.heroView).toBe('classic')

  equipment.showMobile()

  expect(panel.isConnected).toBe(true)
  expect(dataset.heroView).toBe('mobile')
  expect(armySlots()[0]).toHaveAccessibleName(heroArmySlotName('Archer × 7'))
  expect(command).not.toHaveBeenCalled()
})

it('manages hero army tab, incremental updates, swaps, splits, details and upgrade-all', async () => {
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

  await press(/^(?:Upgrade all|Tout améliorer)$/u)

  expect(onUpgradeAll).toHaveBeenCalledWith(5)

  await press(heroArmySlotName('Pikeman × 10'))
  await chooseManagement()

  expect(onManage).toHaveBeenCalledWith(5, 0)

  await press(/Details|Fiche/u)

  expect(command).toHaveBeenCalledWith(41, 5, 0)

  await userEvent.click(splitToggle())
  await press('Augmenter la quantité')

  expect(quantity().value).toBe('6')

  await press('Diminuer la quantité')

  expect(quantity().value).toBe('5')

  await pasteQuantity('3')

  await userEvent.click(armySlots()[1])

  expect(notify).toHaveBeenCalledWith(
    'Choisis un emplacement libre pour scinder.',
  )

  await userEvent.click(armySlots()[2])

  expect(command).toHaveBeenCalledWith(11, 5, 0, 5, 2, 3)

  await userEvent.click(armySlots()[0])
  await userEvent.click(armySlots()[1])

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

  const portrait = () => armySlots()[0].firstElementChild

  const commandsBeforeSelection = command.mock.calls.length

  await userEvent.click(portrait())

  expect(panel.dataset.armySelected).toBe('true')

  await userEvent.click(portrait())

  expect(panel.dataset.armySelected).toBe('false')
  expect(command.mock.calls).toHaveLength(commandsBeforeSelection)

  await userEvent.click(portrait())
  await press(/Details|Fiche/u)

  expect(command).toHaveBeenCalledWith(41, 5, 0)

  const player = playerControls(panel)

  await player.choose(panel, 'Objets de troupe')
})

it.each([
  ['en', 'Choose an empty slot to split.'],
  ['fr', 'Choisis un emplacement libre pour scinder.'],
])(
  'waits for native counts when merging and splitting stacks in %s',
  async (language, invalidTargetMessage) => {
    const { equipment, command, notify } = setupArmyEquipment(language)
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

    const slot = (number) => armySlots()[number]

    equipment.showArmy()
    equipment.update(makeState(10, 4))
    await userEvent.click(slot(0))
    await userEvent.click(slot(1))

    expect(command).toHaveBeenCalledExactlyOnceWith(10, 5, 0, 5, 1, 0)
    expect(slot(1)).toHaveAccessibleName(heroArmySlotName('Archer × 4'))

    command.mockClear()
    equipment.update(makeState(6, 8))
    await userEvent.click(slot(0))
    await userEvent.click(splitToggle())
    await userEvent.click(slot(2))

    expect(notify).toHaveBeenCalledExactlyOnceWith(invalidTargetMessage)
    expect(command).not.toHaveBeenCalled()

    await userEvent.click(slot(1))

    expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 1, 3)
    expect(slot(1)).toHaveAccessibleName(heroArmySlotName('Archer × 8'))

    equipment.update(makeState(3, 11))

    expect(slot(1)).toHaveAccessibleName(heroArmySlotName('Archer × 11'))
  },
)

it('opens unowned hero-for-hire on skills tab and queues showDeployment from map mode', async () => {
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

  await openArmy()
  await userEvent.click(armySlots()[0])
  await userEvent.click(armySlots()[0])

  expect(command).toHaveBeenCalledWith(41, 9, 0)

  equipment.showDeployment(0)
})

it('inspects the candidate’s own troops when the native hero record has no ID', async () => {
  const { equipment, command, onManage, onUpgradeAll } =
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
  await openArmy()

  const firstSlot = armySlots()[0]

  expect(firstSlot).toHaveAccessibleName(heroArmySlotName('Archer × 4'))

  await userEvent.click(firstSlot)

  expect(splitToggle().disabled).toBe(true)
  expect(screen.queryByText('Gérer la troupe')).toBeNull()

  await userEvent.click(armySlots()[1])

  expect(firstSlot.getAttribute('aria-pressed')).toBe('true')
  expect(command).not.toHaveBeenCalled()
  expect(onManage).not.toHaveBeenCalled()
  expect(onUpgradeAll).not.toHaveBeenCalled()

  await userEvent.click(within(firstSlot).getByText('× 4'))

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 12, 0)
})

it('splits the named hero’s army when an older native snapshot omits the hero ID', async () => {
  const { equipment, command, onManage, onUpgradeAll } = setupArmyEquipment()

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

  await press(/^(?:Upgrade all|Tout améliorer)$/u)

  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(12)

  await userEvent.click(armySlots()[0])
  await chooseManagement()

  expect(onManage).toHaveBeenCalledExactlyOnceWith(12, 0)

  await userEvent.click(splitToggle())
  await press('Augmenter la quantité')

  expect(quantity().value).toBe('6')

  await pasteQuantity('7')
  await userEvent.click(armySlots()[1])

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 12, 0, 12, 1, 7)
})

it('preserves the valid split quantity across invalid edits and stops splitting when the turn ends', async () => {
  const { equipment, command, onManage } = setupArmyEquipment()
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

  const slot = (number) => armySlots()[number]

  equipment.showArmy()
  equipment.update(state)
  await userEvent.click(slot(0))
  await userEvent.click(splitToggle())

  for (const amount of ['3', '0', '2.5', '10']) await pasteQuantity(amount)

  expect(quantity().value).toBe('10')

  await userEvent.clear(quantity())
  await userEvent.click(slot(2))

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 21, 0, 21, 2, 3)

  command.mockClear()
  equipment.update({ ...state, turn: false })
  await userEvent.click(slot(0))
  await userEvent.click(slot(1))

  expect(slot(1).getAttribute('aria-pressed')).toBe('true')
  expect(splitToggle().disabled).toBe(true)
  expect(button('Gérer la troupe').disabled).toBe(true)
  expect(onManage).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()

  await press(/Details|Fiche/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 1)
})
