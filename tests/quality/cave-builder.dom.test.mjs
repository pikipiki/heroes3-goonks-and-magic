import { it, expect, vi, afterEach } from 'vitest'
import { createCaveBuilder } from '../../web/cave-builder.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const sampleTownState = {
  mode: 'town',
  buildings: [{ id: 45, name: 'Ext & <1>', built: true }],
  caveBuilder: {
    available: true,
    canAct: true,
    hero: 7,
    town: 3,
    remaining: 2,
    movementCost: 150,
    ruined: false,
    buildings: [
      {
        building: 10,
        name: 'Hall',
        gold: 500,
        minimumExperience: 1000,
        minimumArmyHealth: 200,
        salvage: [2, 0, 1],
        ruinExtensionLosses: [{ name: 'Annex' }],
        ruinStockLosses: [{ count: 4, tier: 2 }],
        reason: 'Blocked',
        occupants: 5,
        evacuationGold: 300,
        enabled: true,
        fightEnabled: true,
        recoverGrailAvailable: true,
        recoverGrailGold: 1000,
      },
      { building: 30, name: 'Tower', gold: 100, enabled: false },
      { building: 32, name: 'Hut', gold: 10, enabled: true },
      {
        building: 31,
        gold: 50,
        occupants: 2,
        evacuationGold: 25,
        enabled: false,
        fightEnabled: false,
      },
    ],
  },
}

it('renders demolition choices, confirms action and handles timeout', () => {
  vi.useFakeTimers()
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const builder = createCaveBuilder({
    root,
    command: (...args) => commands.push(args),
  })

  builder.update({ mode: 'map' })
  const host = root.querySelector('.cave-builder')
  expect(host.hidden).toBe(true)

  builder.update(sampleTownState)
  expect(host.hidden).toBe(false)
  host.querySelector('[data-builder-open]').click()
  const panel = host.querySelector('section')
  expect(panel.hidden).toBe(false)
  expect(panel.textContent).toContain('Cette démolition met la ville en ruine.')

  const extraBtn = document.createElement('button')
  host.append(extraBtn)
  extraBtn.click()
  const evacuate = panel.querySelector('[data-builder-op="0"][data-option="1"]')
  evacuate.click()
  expect(evacuate.getAttribute('aria-pressed')).toBe('true')
  const confirmBtn = panel.querySelector('[data-builder-confirm]')
  confirmBtn.click()
  expect(commands).toEqual([[103, 7, 3, 0, 10, 1]])

  panel.querySelector('[data-builder-op="1"]').click()
  vi.advanceTimersByTime(5000)
  expect(panel.querySelector('[role=status]').textContent).toContain(
    'Aucun changement reçu',
  )

  builder.update({
    mode: 'town',
    caveBuilder: {
      available: true,
      canAct: false,
      remaining: 0,
      ruined: false,
    },
  })
  panel.querySelector('h2').click()
  host.querySelector('[data-builder-close]').click()
  expect(panel.hidden).toBe(true)
})

it('renders ruined town ghost recruitment and faction rebuild options', () => {
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const builder = createCaveBuilder({
    root,
    command: (...args) => commands.push(args),
  })

  builder.update({
    mode: 'town',
    resourceTypes: [{ name: 'Wood' }, { name: 'Mercury' }],
    caveBuilder: {
      available: true,
      canAct: true,
      hero: 1,
      town: 2,
      remaining: 1,
      ruined: true,
      rebuildReady: true,
      rebuildGold: 5000,
      rebuildMinimumExperience: 500,
      rebuildMinimumArmyHealth: 100,
      goonkFaction: 9,
      rebuildFactions: [0, 9],
      ghosts: 12,
      ghostArmySpace: false,
      ghostRecruitment: [
        { count: 1, enabled: true },
        { count: 5, enabled: false, cost: [10, 0, 3] },
      ],
    },
  })
  const host = root.querySelector('.cave-builder')
  host.querySelector('[data-builder-open]').click()
  const panel = host.querySelector('section')
  expect(panel.textContent).toContain('Goonks')
  expect(panel.textContent).toContain('gratuit')
  expect(panel.textContent).toContain('3 ressources')

  const recruitBtn = panel.querySelector(
    '[data-builder-op="4"][data-selection="1"]',
  )
  recruitBtn.click()
  panel.querySelector('[data-builder-confirm]').click()
  expect(commands).toEqual([[103, 1, 2, 4, 1, 0]])

  builder.update({
    mode: 'town',
    caveBuilder: {
      available: true,
      canAct: false,
      hero: 1,
      town: 2,
      remaining: 0,
      ruined: true,
      rebuildReady: false,
      rebuildReadyDay: 8,
      rebuildGold: 2000,
    },
  })
  expect(panel.textContent).toContain('8')

  builder.update({
    mode: 'town',
    caveBuilder: {
      available: true,
      canAct: false,
      hero: 1,
      town: 2,
      remaining: 0,
      ruined: true,
      rebuildReady: false,
      rebuildReason: 'Wait longer',
      rebuildGold: 2000,
      ghosts: 2,
    },
  })
  expect(panel.textContent).toContain('Wait longer')
})
