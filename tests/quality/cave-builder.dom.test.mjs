import { it, expect, vi, afterEach } from 'vitest'
import { screen, within } from 'storybook/test'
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
  expect(root.querySelector('.cave-builder')).toBeNull()

  builder.update(sampleTownState)
  const host = root.querySelector('.cave-builder')
  expect(host.querySelector('section')).toBeNull()
  const launcher = host.querySelector('[data-builder-open]')
  builder.update(structuredClone(sampleTownState))
  expect(host.querySelector('[data-builder-open]')).toBe(launcher)
  launcher.click()
  const panel = host.querySelector('section')
  expect(host.querySelector('[data-builder-open]')).toBeNull()
  expect(document.activeElement).toBe(
    panel.querySelector('[data-builder-close]'),
  )
  expect(panel.textContent).toContain('Cette démolition met la ville en ruine.')

  const extraBtn = document.createElement('button')
  panel.append(extraBtn)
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
  expect(host.querySelector('section')).toBeNull()
  expect(document.activeElement).toBe(host.querySelector('[data-builder-open]'))
})

it('keeps one pending command through reopening and removes the builder on leaving town', () => {
  vi.useFakeTimers()
  const root = document.createElement('main')
  document.body.append(root)
  const command = vi.fn()
  const builder = createCaveBuilder({ root, command })
  builder.update(sampleTownState)
  const click = (selector) => root.querySelector(selector).click()

  click('[data-builder-open]')
  click('[data-builder-op="0"]')
  click('[data-builder-confirm]')
  click('[data-builder-close]')
  expect(root.querySelector('section')).toBeNull()
  click('[data-builder-open]')
  click('[data-builder-op="0"]')
  expect(root.querySelector('[data-builder-confirm]').disabled).toBe(true)
  expect(root.querySelector('[role=status]').textContent).toBe(
    'En attente du jeu…',
  )
  expect(command).toHaveBeenCalledOnce()

  builder.update({ mode: 'map' })
  expect(root.querySelector('.cave-builder')).toBeNull()
  vi.advanceTimersByTime(5000)
  builder.update(sampleTownState)
  click('[data-builder-open]')
  expect(root.querySelector('[role=status]').textContent).toBe(
    'Choisis une action.',
  )
  expect(root.querySelector('[data-builder-confirm]').disabled).toBe(true)
  expect(command).toHaveBeenCalledOnce()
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

it('keeps native acknowledgement and cleanup working inside the Material dialog', () => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    new DOMRect(0, 0, 320, 400),
  ])
  const root = document.createElement('main')
  root.id = 'mobile-app'
  document.body.append(root)

  const receipt = structuredClone(sampleTownState)
  receipt.caveBuilder.remaining = 1
  const command = vi.fn(() => builder.update(receipt))
  const builder = createCaveBuilder({ root, command })
  builder.update(sampleTownState)
  root.querySelector('[data-builder-open]').click()

  const dialog = root.querySelector('.MuiDialog-root [role=dialog]')
  expect(dialog).not.toBeNull()
  dialog.querySelector('[data-builder-op="0"]').click()
  dialog.querySelector('[data-builder-confirm]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(103, 7, 3, 0, 10, 1)
  vi.advanceTimersByTime(5000)
  expect(dialog.querySelector('[role=status]').textContent).toBe(
    'Choisis une action.',
  )

  dialog.querySelector('[data-builder-close]').click()
  expect(root.querySelector('.builder-scroll')).toBeNull()
  expect(document.activeElement).toBe(root.querySelector('[data-builder-open]'))
})

it('keeps the launcher in the town scene, away from the action dock', () => {
  const root = document.createElement('main')
  root.id = 'mobile-app'
  const scene = document.createElement('div')
  scene.className = 'mobile-play'
  scene.setAttribute('role', 'region')
  scene.setAttribute('aria-label', 'Ville')
  root.append(scene)
  document.body.append(root)
  createCaveBuilder({ root, command: vi.fn() }).update(sampleTownState)

  const launcher = () =>
    within(screen.getByRole('region', { name: 'Ville' })).getByRole('button', {
      name: 'Bâtisseur',
    })
  launcher().click()
  screen.getByRole('button', { name: /^(Fermer|Close)/ }).click()
  expect(launcher()).toBeTruthy()
})
