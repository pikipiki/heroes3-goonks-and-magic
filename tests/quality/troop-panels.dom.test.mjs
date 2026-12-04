import { it, expect, vi, afterEach } from 'vitest'
import { createTroopDeployment } from '../../web/troop-deployment.mjs'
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

function sampleDeployState(overrides = {}) {
  return {
    mode: 'hero',
    turn: true,
    troopDeployment: {
      heroId: 10,
      revision: 1,
      troops: [
        { slot: 0, name: 'Pikeman', count: 5, maximum: 4 },
        { slot: 1, name: 'Archer', count: 1, maximum: 0 },
        { slot: 2, name: 'Griffin', count: 3, maximum: 2 },
      ],
      targets: [
        { direction: 0, x: 4, y: 5, available: true },
        { direction: 1, x: 5, y: 5, available: false },
      ],
      ...overrides,
    },
  }
}

it('manages troop deployment selection, quantity inputs, confirm, timeout and closure', () => {
  vi.useFakeTimers()
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const deployment = createTroopDeployment({
    root,
    command: (...args) => commands.push(args),
  })
  const panel = root.querySelector('.troop-deployment-page')

  deployment.show(0)
  expect(deployment.paint()).toBe(false)

  deployment.update(sampleDeployState())
  deployment.show(9)
  expect(deployment.paint()).toBe(true)

  localeSession.language = 'fr'
  deployment.update(sampleDeployState())
  const countInput = panel.querySelector('[data-deploy-count]')
  countInput.focus()
  countInput.value = '3'
  countInput.dispatchEvent(new Event('input', { bubbles: true }))
  countInput.value = '99'
  countInput.dispatchEvent(new Event('input', { bubbles: true }))
  countInput.dispatchEvent(new Event('change', { bubbles: true }))
  expect(countInput.value).toBe('3')

  countInput.blur()
  panel.querySelector('[data-deploy-delta="1"]').click()
  panel.querySelector('[data-deploy-max]').click()
  panel.querySelector('[data-deploy-direction="0"]').click()
  panel.querySelector('[data-deploy-return]').checked = true
  panel.querySelector('[data-deploy-confirm]').click()
  expect(commands).toEqual([[110, 10, 0, 4, 0, 1]])

  panel
    .querySelector('[data-deploy-count]')
    .dispatchEvent(new Event('input', { bubbles: true }))
  panel
    .querySelector('[data-deploy-troop]')
    .dispatchEvent(new Event('change', { bubbles: true }))
  panel.querySelector('[data-deploy-back]').click()
  deployment.update(sampleDeployState({ revision: 1 }))

  vi.advanceTimersByTime(5000)
  expect(panel.querySelector('[data-deploy-summary]').textContent).toContain(
    'Dépôt non confirmé',
  )

  panel.querySelector('[data-deploy-return]').checked = false
  panel.querySelector('[data-deploy-confirm]').click()
  deployment.update(sampleDeployState({ revision: 2 }))
  expect(panel.hidden).toBe(true)
})

it('handles troop deployment edge cases, invalid confirms and hero switching', () => {
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const deployment = createTroopDeployment({
    root,
    command: (...args) => commands.push(args),
  })
  const panel = root.querySelector('.troop-deployment-page')

  deployment.update(sampleDeployState())
  deployment.show(2)
  const select = panel.querySelector('[data-deploy-troop]')
  select.value = '1'
  select.dispatchEvent(new Event('change', { bubbles: true }))
  expect(panel.querySelector('[data-deploy-summary]').textContent).toContain(
    'cannot be left here',
  )

  const confirmBtn = panel.querySelector('[data-deploy-confirm]')
  confirmBtn.disabled = false
  confirmBtn.click()
  panel.querySelector('h2').click()
  panel.dispatchEvent(new Event('input', { bubbles: true }))
  expect(commands).toEqual([])

  panel.querySelector('[data-deploy-back]').click()
  expect(panel.hidden).toBe(true)

  deployment.show(0)
  deployment.update(sampleDeployState({ troops: [] }))
  expect(panel.hidden).toBe(true)

  deployment.update(sampleDeployState())
  deployment.show(0)
  deployment.update(sampleDeployState({ heroId: 99 }))
  expect(panel.hidden).toBe(true)

  deployment.update({ mode: 'map', turn: true })
  expect(panel.hidden).toBe(true)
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
