import '@testing-library/jest-dom/vitest'
import { heroArmySlotName } from './hero-army-test-names.mts'
import { screen, userEvent, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import {
  armyState,
  mountEquipment,
  pikemen,
} from './hero-equipment-variant-fixtures.mjs'

const single = { id: 2, name: 'Archer', count: 1 }

const button = (name) => screen.getByRole('button', { name })

const press = (name) => userEvent.click(button(name))

const openArmy = () => press(/^(?:Army|Armée) · /u)

const splitToggle = () =>
  screen.getByRole('checkbox', { name: /Split|Scinder/u })

const quantity = (name = /^(?:Split quantity|Quantité à scinder)$/u) =>
  screen.queryByRole('spinbutton', { name })

async function writeQuantity(amount) {
  await userEvent.clear(quantity())
  await userEvent.type(quantity(), amount)
}

it('mounts split controls only while enabled and keeps keyboard focus on the toggle', async () => {
  const { equipment, command } = mountEquipment('en')

  equipment.update(armyState([pikemen, single]))
  await openArmy()

  expect(quantity()).toBeNull()

  await press(heroArmySlotName('Pikeman × 10'))
  await userEvent.click(splitToggle())

  expect(document.activeElement).toBe(splitToggle())
  expect(quantity().value).toBe('5')
  expect(quantity().min).toBe('1')
  expect(quantity().max).toBe('9')
  expect(quantity().getAttribute('data-mui-field')).toBe('text')

  await press('Increase quantity')

  expect(quantity().value).toBe('6')

  await press('Decrease quantity')

  expect(quantity().value).toBe('5')

  equipment.update({ mode: 'creature' })

  expect(quantity()).toBeNull()

  equipment.update(armyState([pikemen, single]))

  expect(quantity().value).toBe('5')

  await userEvent.click(splitToggle())

  expect(document.activeElement).toBe(splitToggle())
  expect(quantity()).toBeNull()

  await userEvent.click(splitToggle())

  expect(quantity().value).toBe('5')

  await press(heroArmySlotName('Empty slot #3'))

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 2, 5)
  expect(quantity()).toBeNull()
})

it('keeps focus and split quantity when the army is rebuilt in French', async () => {
  const { equipment, command } = mountEquipment('en')
  const initial = armyState([pikemen, single])

  equipment.update(initial)
  await openArmy()
  await press(heroArmySlotName('Pikeman × 10'))
  await userEvent.click(splitToggle())
  await writeQuantity('3')
  button(heroArmySlotName('Pikeman × 10')).focus()

  localeSession.language = 'fr'
  equipment.update({
    ...initial,
    heroWindow: { ...initial.heroWindow, mana: 6 },
  })

  expect(button('Gérer la troupe')).toBeTruthy()
  expect(splitToggle().checked).toBe(true)
  expect(document.activeElement).toBe(button(heroArmySlotName('Pikeman × 10')))
  expect(quantity('Quantité à scinder').value).toBe('3')

  await press('Augmenter la quantité')
  await press('Diminuer la quantité')

  expect(quantity('Quantité à scinder').value).toBe('3')

  await press(heroArmySlotName('Emplacement libre #3'))

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 5, 0, 5, 2, 3)
})

it('updates army slots in place and keeps troop management on the selection', async () => {
  const onManage = vi.fn()
  const { equipment } = mountEquipment('en', { onManage })

  const slots = () =>
    screen
      .getAllByRole('button', { name: /^(?:#\d+|Empty slot|Emplacement libre)| × /u })

  equipment.update(
    armyState([pikemen, single], {
      slots: [{ slot: 0, name: 'Helm', description: 'Knowledge +2' }],
    }),
  )
  await press(/Helm/u)

  expect(screen.getByText('Knowledge +2')).toBeTruthy()

  await openArmy()
  await press(heroArmySlotName('Archer × 1'))
  equipment.update(armyState([pikemen, single, null]))
  equipment.update(armyState([null, single, pikemen]))

  expect(screen.queryByText('Knowledge +2')).toBeNull()
  const orderedSlots = slots().slice(0, 3)

  expect(orderedSlots).toHaveLength(3)
  expect(orderedSlots[0]).toHaveAccessibleName(heroArmySlotName('Empty slot #1'))
  expect(orderedSlots[1]).toHaveAccessibleName(heroArmySlotName('Archer × 1'))
  expect(orderedSlots[2]).toHaveAccessibleName(heroArmySlotName('Pikeman × 10'))
  expect(button(heroArmySlotName('Archer × 1')).getAttribute('aria-pressed')).toBe('true')
  expect(button('Manage troop').disabled).toBe(false)

  await press('Manage troop')

  expect(onManage).toHaveBeenCalledExactlyOnceWith(5, 1)

  await press(heroArmySlotName('Pikeman × 10'))
  equipment.update(armyState([null, single, { ...pikemen, count: 9 }]))
  await press(heroArmySlotName('Empty slot #1'))
  equipment.update(armyState([null, single, pikemen], { owned: false }))
  equipment.update(armyState([], { owned: false }))

  expect(button('Upgrade all').disabled).toBe(true)
})

it('keeps focus and clears the French controls when a selected troop disappears', async () => {
  const { equipment, command } = mountEquipment('fr')

  equipment.update(armyState([pikemen, single]))
  await openArmy()

  const slot = button(heroArmySlotName('Pikeman × 10'))
  const inspect = button(/Fiche/u)

  await userEvent.click(slot)
  slot.focus()

  expect(inspect.disabled).toBe(false)

  equipment.update(armyState([null, single]))

  expect(document.activeElement).toBe(slot)
  expect(button(heroArmySlotName('Emplacement libre #1'))).toBe(slot)
  expect(inspect.disabled).toBe(true)
  expect(splitToggle().disabled).toBe(true)
  expect(button('Gérer la troupe').disabled).toBe(true)

  equipment.update(armyState([{ ...pikemen, count: 9 }, single]))

  expect(document.activeElement).toBe(slot)
  expect(button(heroArmySlotName('Pikeman × 9'))).toBe(slot)

  await userEvent.click(inspect)

  expect(command).not.toHaveBeenCalled()

  const remaining = button(heroArmySlotName('Archer × 1'))

  await userEvent.click(remaining)

  expect(command).not.toHaveBeenCalled()
  expect(remaining.getAttribute('aria-pressed')).toBe('true')

  await userEvent.click(inspect)

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 1)
})

it.each([
  { remainingCount: 1, focusedQuantity: true },
  { remainingCount: 0, focusedQuantity: true },
  { remainingCount: 1, focusedQuantity: false },
])(
  'ends the split at $remainingCount creatures with quantity focus $focusedQuantity',
  async ({ remainingCount, focusedQuantity }) => {
    const { equipment, command } = mountEquipment('en')

    equipment.update(armyState([pikemen, single]))
    await openArmy()

    const source = button(heroArmySlotName('Pikeman × 10'))

    await userEvent.click(source)
    await userEvent.click(splitToggle())

    expect(quantity().value).toBe('5')

    await writeQuantity('3')

    const upgrade = button('Upgrade all')
    const focusOrigin = focusedQuantity ? quantity() : upgrade

    focusOrigin.focus()

    expect(document.activeElement).toBe(focusOrigin)

    const remaining = remainingCount
      ? { ...pikemen, count: remainingCount }
      : null

    equipment.update(armyState([remaining, single]))

    expect(splitToggle().checked).toBe(false)
    expect(splitToggle().disabled).toBe(true)
    expect(quantity()).toBeNull()
    expect(source.isConnected).toBe(true)
    expect(document.activeElement).toBe(focusedQuantity ? source : upgrade)
    expect(command).not.toHaveBeenCalled()

    equipment.update(armyState([pikemen, single]))

    expect(quantity()).toBeNull()

    if (!remainingCount) {
      expect(splitToggle().disabled).toBe(true)

      await press(heroArmySlotName('Pikeman × 10'))
    }

    expect(splitToggle().disabled).toBe(false)

    await userEvent.click(splitToggle())

    expect(quantity().value).toBe('5')
  },
)

it('prefers the native hero ID when another army has the same name', async () => {
  const onManage = vi.fn()
  const onUpgradeAll = vi.fn()
  const { equipment, command } = mountEquipment('en', {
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

  expect(screen.queryByRole('button', { name: /Pikeman/u })).toBeNull()

  await press('Upgrade all')

  expect(onUpgradeAll).toHaveBeenCalledExactlyOnceWith(12)

  await press(heroArmySlotName('Archer × 4'))
  await press('Manage troop')

  expect(onManage).toHaveBeenCalledExactlyOnceWith(12, 0)

  await press(/Details/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 12, 0)
})

it('matches a legacy hero snapshot by name and keeps inspection on that army', async () => {
  const { equipment, command } = mountEquipment('en')

  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: { name: 'Orrin', owned: true, slots: [] },
    armies: [
      { id: 8, name: 'Garrison', slots: [pikemen] },
      { id: 12, name: 'Orrin', slots: [single] },
    ],
  })
  await openArmy()

  expect(screen.queryByRole('button', { name: /Pikeman/u })).toBeNull()

  await press(heroArmySlotName('Archer × 1'))
  await press(/Details/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 12, 0)
})

it('keeps creature inspection available when the turn ends during a selection', async () => {
  const onManage = vi.fn()
  const { equipment, command } = mountEquipment('fr', { onManage })
  const currentArmy = armyState([pikemen, single])

  equipment.update(currentArmy)
  await openArmy()

  const slot = button(heroArmySlotName('Pikeman × 10'))
  const manage = button('Gérer la troupe')
  const inspect = button(/Fiche/u)

  await userEvent.click(slot)

  expect(splitToggle().disabled).toBe(false)
  expect(manage.disabled).toBe(false)

  equipment.update({ ...currentArmy, turn: false })

  expect(slot.getAttribute('aria-pressed')).toBe('true')
  expect(splitToggle().disabled).toBe(true)
  expect(button('Gérer la troupe')).toBe(manage)
  expect(manage.disabled).toBe(true)
  expect(inspect.disabled).toBe(false)

  await userEvent.click(manage)
  await userEvent.click(inspect)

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
  async (language, openLabel, title, confirmLabel) => {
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
    await openArmy()
    await press(heroArmySlotName('Archer × 10'))

    const origin = button(/^(?:More actions|Autres actions|Plus d’actions)$/u)

    await userEvent.click(origin)
    await userEvent.click(screen.getByRole('menuitem', { name: openLabel }))

    const equipment = screen.getByRole('dialog', { name: title })
    const inEquipment = within(equipment)
    const confirm = inEquipment.getByRole('button', { name: confirmLabel })

    expect(inEquipment.getByRole('heading', { name: title })).toBeTruthy()
    expect(inEquipment.getByRole('combobox').textContent).toBe('Archer')
    expect(view.equipment.paint(document.createElement('canvas'))).toBe(true)
    expect(confirm.disabled).toBe(true)

    await userEvent.click(inEquipment.getByRole('button', { name: /Banner/u }))
    await userEvent.click(confirm)
    await userEvent.click(confirm)

    expect(view.command.mock.calls).toEqual([[101, 7, 2, 22, 13, -1]])
    expect(confirm.disabled).toBe(true)

    view.equipment.update({
      ...state,
      troopEquipment: {
        ...state.troopEquipment,
        troops: [infantry, { ...troop, equipped: banner, inventory: [] }],
      },
    })

    expect(inEquipment.getByText('Banner')).toBeTruthy()

    await userEvent.click(
      inEquipment.getByRole('button', { name: /Back|Retour/u }),
    )

    expect(equipment.isConnected).toBe(false)
    expect(document.activeElement).toBe(origin)
    expect(button(heroArmySlotName('Archer × 10')).getAttribute('aria-pressed')).toBe('true')
  },
)
