import { screen, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { createTroopEquipment } from '../../web/troop-equipment.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { editUnrelatedField, playerControls } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

function sampleEquipmentState(overrides = {}) {
  return {
    mode: 'hero',
    troopEquipment: {
      heroId: 12,
      canAct: true,
      troops: [
        {
          slot: 0,
          name: 'Archer & <1>',
          attack: 6,
          defense: 3,
          health: 10,
          speed: 4,
          shooter: true,
          magicDamageReduction: 25,
          physicalDamageBonus: 15,
          rangedDamageBonus: 20,
          canRemove: true,
          equipped: {
            id: 50,
            icon: 7,
            name: 'War Banner',
            description: 'Boosts {stats}',
          },
          inventory: [
            {
              id: 51,
              backpackSlot: 2,
              icon: 8,
              name: 'Shield',
              description: 'Armor & <bonus>',
              allowed: true,
            },
            {
              id: 52,
              backpackSlot: 3,
              icon: 9,
              name: 'Locked',
              description: 'Restricted',
              allowed: false,
            },
          ],
        },
        {
          slot: 1,
          name: 'Pikeman',
          attack: 4,
          defense: 5,
          health: 10,
          speed: 4,
          shooter: false,
          canRemove: false,
          equipped: null,
          inventory: [],
        },
      ],
      ...overrides,
    },
  }
}

const page = () => screen.queryByRole('dialog')

const button = (name) => within(page()).getByRole('button', { name })

const confirmButton = () => button(/^Confirm/u)

const troopField = () => screen.getByRole('combobox', { name: /^Troop/u })

const message = (text) => within(page()).getByText(text)

function mountEquipment(command) {
  const root = document.createElement('div')

  document.body.append(root)

  const equipment = createTroopEquipment({ root, command })
  const { user } = playerControls(root)

  return {
    root,
    equipment,
    user,
    press: (name) => user.click(button(name)),
    confirm: () => user.click(confirmButton()),
  }
}

it('manages troop equipment inspection, equipping, replacing, removing and timers', async () => {
  const limits = controlNetworkLimits()
  const commands = []
  const { root, equipment, press, confirm } = mountEquipment((...args) =>
    commands.push(args),
  )

  equipment.show(0)

  expect(page()).toBeNull()
  expect(equipment.paint()).toBe(false)

  equipment.update(sampleEquipmentState())

  expect(page()).toBeNull()

  equipment.show(9)

  const panel = page()

  expect(equipment.paint()).toBe(true)

  localeSession.language = 'fr'
  equipment.update(sampleEquipmentState())
  await press(/^Shield/u)
  await confirm()

  expect(commands.at(-1)).toEqual([101, 12, 0, 2, 51, 50])

  equipment.update(sampleEquipmentState())

  expect(limits.map(({ duration }) => duration)).toEqual([5000])

  await passLimits(limits)
  await press('Remettre dans le sac')
  await confirm()

  expect(commands.at(-1)).toEqual([101, 12, 0, -1, 50, 50])

  const withoutItem = sampleEquipmentState()

  withoutItem.troopEquipment.troops[0].equipped = null
  withoutItem.troopEquipment.troops[0].inventory = [
    withoutItem.troopEquipment.troops[0].inventory[0],
  ]
  equipment.update(withoutItem)
  await press(/^Shield/u)
  await confirm()

  expect(commands.at(-1)).toEqual([101, 12, 0, 2, 51, -1])

  const removedTroop = sampleEquipmentState({ troops: [] })

  equipment.update(removedTroop)

  expect(panel.isConnected).toBe(false)
  expect(root.hasAttribute('data-troop-equipment')).toBe(false)
})

it('explains why equipment cannot be confirmed and enables it after selection', async () => {
  localeSession.language = 'fr'

  const command = vi.fn()
  const { equipment, press, confirm } = mountEquipment(command)
  const state = sampleEquipmentState()
  const troop = state.troopEquipment.troops[0]
  const [item] = troop.inventory

  troop.inventory = []
  equipment.update(state)
  equipment.show(0)

  expect(confirmButton().disabled).toBe(true)
  expect(message(/aucun objet de troupe/u)).toBeTruthy()

  troop.inventory = [{ ...item, allowed: false }]
  state.troopEquipment.canAct = false
  equipment.update(state)

  expect(confirmButton().disabled).toBe(true)
  expect(message(/pendant ton tour/u)).toBeTruthy()

  state.troopEquipment.canAct = true
  equipment.update(state)

  expect(confirmButton().disabled).toBe(true)
  expect(message(/Aucun de ces objets/u)).toBeTruthy()

  troop.inventory[0].allowed = true
  equipment.update(state)
  await press(/^Shield/u)

  expect(confirmButton().disabled).toBe(false)
  expect(message(`Remplacer War Banner par ${item.name}`)).toBeTruthy()

  await confirm()

  expect(command).toHaveBeenCalledOnce()
  expect(message(/En attente du jeu/u)).toBeTruthy()

  equipment.update({ mode: 'map' })
})

it('handles troop equipment slot changes, invalid confirms, hero changes and missing document', async () => {
  localeSession.language = 'en'

  const command = vi.fn()
  const { root, equipment, user } = mountEquipment(command)

  const baseState = sampleEquipmentState()

  baseState.troopEquipment.troops[1].inventory = undefined
  baseState.troopEquipment.troops[1].name = undefined
  equipment.update(baseState)
  equipment.show(1)

  const panel = page()

  troopField().focus()
  equipment.update(baseState)
  await user.selectOptions(troopField(), '0')

  expect(screen.getByRole('heading', { name: 'Archer & <1>' })).toBeTruthy()

  await editUnrelatedField(user, panel)
  await user.click(screen.getByRole('heading', { name: 'Troop equipment' }))

  const confirmBtn = confirmButton()

  expect(confirmBtn.disabled).toBe(true)

  confirmBtn.disabled = false
  await user.click(confirmBtn)

  const extraBtn = document.createElement('button')

  panel.append(extraBtn)
  await user.click(extraBtn)
  extraBtn.remove()

  expect(command).not.toHaveBeenCalled()

  const back = button('← Back to hero')

  await user.click(back)

  expect(panel.isConnected).toBe(false)

  await user.click(back)

  expect(page()).toBeNull()

  const removedOpener = document.createElement('button')

  root.append(removedOpener)
  equipment.show(0, removedOpener)

  const reopened = page()

  equipment.show(0, removedOpener)

  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  expect(reopened).not.toBe(panel)

  removedOpener.remove()
  equipment.update(sampleEquipmentState({ heroId: 99 }))

  expect(reopened.isConnected).toBe(false)

  equipment.update({ mode: 'map' })

  installScreenComponents().dispose()
  await Promise.resolve()
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', () => ({
    createUIElement: vi.fn(),
    renderMarkup: vi.fn(),
  }))
  vi.doMock('../../web/progression-choices.mjs', () => ({
    paintProgressionArtifacts: vi.fn(),
  }))
  vi.doMock('../../web/ui/mui-runtime.mjs', () => ({
    disposeMaterialRoot: vi.fn(),
    readMessage: vi.fn(),
    showTroopEquipmentCurrent: vi.fn(),
    updateScreen: vi.fn(),
  }))
  vi.stubGlobal('document', undefined)

  const noDocMod = await import('../../web/troop-equipment.mjs')

  expect(typeof noDocMod.createTroopEquipment).toBe('function')

  vi.doUnmock('../../web/ui/material-components.mjs')
  vi.doUnmock('../../web/progression-choices.mjs')
  vi.doUnmock('../../web/ui/mui-runtime.mjs')
})

it('keeps the selection stable and clears waiting on a synchronous equipment receipt', async () => {
  const limits = controlNetworkLimits()

  localeSession.language = 'en'

  const initial = sampleEquipmentState()
  const accepted = structuredClone(initial)
  const troop = accepted.troopEquipment.troops[0]

  troop.equipped = troop.inventory.shift()

  const command = vi.fn(() => {
    if (command.mock.calls.length === 1) trigger.click()

    equipment.update(accepted)
  })
  const { equipment, press, confirm } = mountEquipment(command)

  equipment.update(initial)
  equipment.show(0)

  const panel = page()
  const trigger = confirmButton()

  await press(/^Shield/u)
  await confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(101, 12, 0, 2, 51, 50)
  expect(message('Shield')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /^Shield/u })).toBeNull()
  expect(trigger.disabled).toBe(true)
  expect(troopField().value).toBe('0')

  await press('← Back to hero')

  expect(panel.isConnected).toBe(false)

  trigger.click()
  await passLimits(limits)

  expect(page()).toBeNull()
  expect(command).toHaveBeenCalledOnce()
})

it.each([
  ['nothing is equipped any more', { equipped: null }],
  ['the item can no longer be removed', { canRemove: false }],
])('stops a removal once %s', async (reason, change) => {
  localeSession.language = 'en'

  const command = vi.fn()
  const { equipment, press } = mountEquipment(command)
  const state = sampleEquipmentState()

  equipment.update(state)
  equipment.show(0)
  await press('Return to backpack')

  expect(confirmButton().disabled).toBe(false)

  Object.assign(state.troopEquipment.troops[0], change)
  equipment.update(state)

  expect(confirmButton().disabled).toBe(true)
  expect(command).not.toHaveBeenCalled()
})
