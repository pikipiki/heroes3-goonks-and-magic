import { it, expect, vi, afterEach } from 'vitest'
import { createTroopEquipment } from '../../web/troop-equipment.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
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

it('manages troop equipment inspection, equipping, replacing, removing and timers', () => {
  vi.useFakeTimers()
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const equipment = createTroopEquipment({
    root,
    command: (...args) => commands.push(args),
  })
  const panel = root.querySelector('.troop-equipment-page')

  equipment.show(0)
  expect(equipment.paint()).toBe(false)

  equipment.update(sampleEquipmentState())
  equipment.show(9)
  expect(equipment.paint()).toBe(true)

  localeSession.language = 'fr'
  equipment.update(sampleEquipmentState())
  panel.querySelector('[data-troop-item="51"]').click()
  panel.querySelector('[data-troop-confirm]').click()
  expect(commands.at(-1)).toEqual([101, 12, 0, 2, 51, 50])
  equipment.update(sampleEquipmentState())

  vi.advanceTimersByTime(5000)
  panel.querySelector('[data-troop-remove]').click()
  panel.querySelector('[data-troop-confirm]').click()
  expect(commands.at(-1)).toEqual([101, 12, 0, -1, 50, 50])

  const withoutItem = sampleEquipmentState()
  withoutItem.troopEquipment.troops[0].equipped = null
  withoutItem.troopEquipment.troops[0].inventory = [
    withoutItem.troopEquipment.troops[0].inventory[0],
  ]
  equipment.update(withoutItem)
  panel.querySelector('[data-troop-item="51"]').click()
  panel.querySelector('[data-troop-confirm]').click()
  expect(commands.at(-1)).toEqual([101, 12, 0, 2, 51, -1])

  const removedTroop = sampleEquipmentState({ troops: [] })
  equipment.update(removedTroop)
  expect(panel.hidden).toBe(true)
})

it('handles troop equipment slot changes, invalid confirms, hero changes and missing document', async () => {
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  const equipment = createTroopEquipment({ root, command: vi.fn() })
  const panel = root.querySelector('.troop-equipment-page')

  const baseState = sampleEquipmentState()
  baseState.troopEquipment.troops[1].inventory = undefined
  baseState.troopEquipment.troops[1].name = undefined
  equipment.update(baseState)
  equipment.show(1)

  const selector = panel.querySelector('[data-troop-select]')
  selector.focus()
  equipment.update(baseState)
  selector.value = '0'
  selector.dispatchEvent(new Event('change', { bubbles: true }))
  panel.dispatchEvent(new Event('change', { bubbles: true }))
  panel.querySelector('h2').click()

  const confirmBtn = panel.querySelector('[data-troop-confirm]')
  confirmBtn.disabled = false
  confirmBtn.click()
  const extraBtn = document.createElement('button')
  panel.append(extraBtn)
  extraBtn.click()
  panel.querySelector('[data-troop-back]').click()
  expect(panel.hidden).toBe(true)

  equipment.show(0)
  equipment.update(sampleEquipmentState({ heroId: 99 }))
  expect(panel.hidden).toBe(true)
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
  vi.stubGlobal('document', undefined)
  const noDocMod = await import('../../web/troop-equipment.mjs')
  expect(typeof noDocMod.createTroopEquipment).toBe('function')
  vi.doUnmock('../../web/ui/material-components.mjs')
  vi.doUnmock('../../web/progression-choices.mjs')
})
