import { it, expect, vi, afterEach } from 'vitest'
import { screen } from 'storybook/test'

vi.hoisted(() => {
  if (!HTMLImageElement.prototype.decode) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import { createTownServices } from '../../web/town-services.mjs'
import { createHeroEquipment } from '../../web/hero-equipment.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  delete window.goonkHeroIconAtlas
  localeSession.language = 'en'
  vi.restoreAllMocks()
})

function createPlayRoot() {
  const root = document.createElement('div')
  root.id = 'mobile-app'
  const play = document.createElement('div')
  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)
  return { root, play }
}

const smithState = {
  mode: 'dialog',
  dialogKind: 'blacksmith',
  blacksmith: {
    unit: { name: 'Ballista & <Bolt>' },
    cost: 2500,
    canBuy: true,
    preview: { x: 10, y: 20, w: 100, h: 80 },
  },
}

it('renders blacksmith and thieves guild town services and paints previews', () => {
  const { root, play } = createPlayRoot()

  let now = 100
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const commands = []
  const services = createTownServices({
    root,
    command: (...args) => commands.push(args),
  })

  services.update({ mode: 'town' })
  expect(play.querySelector('.town-service')).toBeNull()
  expect(services.paint({ width: 800, height: 600 })).toBe(false)

  services.update(smithState)
  services.update(smithState)
  const panel = play.querySelector('.town-service')
  const drawCalls = []
  const canvas = panel.querySelector('canvas')
  canvas.getContext = () => ({ drawImage: (...args) => drawCalls.push(args) })
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(0)

  now = 250
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(1)

  panel.querySelector('[data-service-buy]').click()
  expect(commands.at(-1)).toEqual([1])
  panel.querySelector('[data-service-back]').click()
  expect(commands.at(-1)).toEqual([0])

  services.update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { canBuy: false, alreadyOwned: true },
  })
  expect(panel.textContent).toContain('already owns')
  panel.querySelector('[data-service-buy]').click()
  panel.querySelector('h3').click()
  services.update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { canBuy: false, alreadyOwned: false },
  })
  expect(panel.textContent).toContain('visiting hero')
  now = 500
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(1)
  const extraBtn = document.createElement('button')
  panel.append(extraBtn)
  extraBtn.click()
  services.update({
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    thievesGuild: {
      rankCount: 1,
      rows: [{ label: 'Towns', entries: [{ player: 0, text: '1', icon: 2 }] }],
    },
  })
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  const iconCanvas = document.createElement('canvas')
  iconCanvas.dataset.guildIcon = '9'
  const iconDraws = []
  iconCanvas.getContext = () => ({
    clearRect: vi.fn(),
    drawImage: (...args) => iconDraws.push(args),
  })
  panel.append(iconCanvas)
  window.goonkHeroIconAtlas = { width: 384, height: 384 }
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(services.paint({ width: 800, height: 600 })).toBe(true)
  expect(iconDraws).toHaveLength(1)

  const backBtn = document.createElement('button')
  backBtn.setAttribute('data-service-back', '')
  panel.append(backBtn)
  backBtn.click()
  expect(commands.at(-1)).toEqual([1])
})

it('releases the service commands on exit and restores the current service on return', () => {
  const { root } = createPlayRoot()
  const command = vi.fn()
  const services = createTownServices({ root, command })
  services.update(smithState)
  const panel = root.querySelector('.town-service')
  const previousBuy = panel.querySelector('[data-service-buy]')

  services.update({ mode: 'town' })
  expect(root.querySelector('.town-service')).toBeNull()
  expect(previousBuy.isConnected).toBe(false)
  previousBuy.click()
  expect(command).not.toHaveBeenCalled()
  expect(services.paint({ width: 800, height: 600 })).toBe(false)

  services.update(smithState)
  const currentBuy = root.querySelector('[data-service-buy]')
  expect(currentBuy).not.toBe(previousBuy)
  currentBuy.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(1)
})

it('keeps hero equipment hidden when opened before a hero is available', () => {
  const { root } = createPlayRoot()
  const equipment = createHeroEquipment({ root, command: vi.fn() })
  equipment.showArmy()
  equipment.showMobile()
  expect(screen.queryByLabelText('Hero equipment')).toBeNull()
})

it.each([
  ['fr', 'PV de base', 'Soins par action'],
  ['en', 'Base HP', 'Healing per action'],
])(
  'compares the current and next native machine stats in %s',
  (language, health, healing) => {
    localeSession.language = language
    const { root } = createPlayRoot()
    const services = createTownServices({ root, command: vi.fn() })
    services.update({
      ...smithState,
      blacksmith: {
        ...smithState.blacksmith,
        upgrade: {
          level: 2,
          remaining: 3,
          qualified: true,
          currentStats: { baseHealth: 150, healing: 160 },
          nextStats: { baseHealth: 175, healing: 180 },
        },
      },
    })
    const stats = root.querySelector('.town-service .ui-stat-grid')
    expect(stats.textContent).toContain(health)
    expect(stats.textContent).toContain(healing)
    expect(
      [...stats.querySelectorAll('dd')].map((value) => value.textContent),
    ).toEqual(['150 → 175', '160 → 180'])
  },
)

it('shows the current machine level, price and reasons an upgrade is blocked', () => {
  const { root } = createPlayRoot()
  const command = vi.fn()
  const services = createTownServices({ root, command })
  const { blacksmith } = smithState
  for (const [canBuy, remaining, qualified, expected] of [
    [true, 2, true, 'Current level 2'],
    [false, 0, true, 'daily limit'],
    [false, 1, false, 'level 3 hero'],
    [false, 1, true, 'Not enough gold'],
  ]) {
    services.update({
      ...smithState,
      blacksmith: {
        ...blacksmith,
        canBuy,
        cost: 1500,
        upgrade: { level: 3, remaining, qualified },
      },
    })
    const panel = root.querySelector('.town-service')
    const buy = panel.querySelector('[data-service-buy]')
    expect(panel.textContent).toContain(expected)
    expect(panel.querySelector('.service-cost').textContent).toBe('1,500')
    expect(buy.textContent).toBe('Upgrade to level 3')
    expect(buy.disabled).toBe(!canBuy)
    buy.click()
  }
  expect(command).toHaveBeenCalledExactlyOnceWith(1)
})

it.each([
  [0, true, 'La forge a atteint sa limite quotidienne.'],
  [1, false, 'Héros de niveau 4 requis.'],
  [1, true, 'Or insuffisant.'],
])(
  'explains why a machine upgrade is blocked in French (%s, %s)',
  (remaining, qualified, message) => {
    localeSession.language = 'fr'
    const { root } = createPlayRoot()
    const services = createTownServices({ root, command: vi.fn() })
    services.update({
      ...smithState,
      blacksmith: {
        ...smithState.blacksmith,
        canBuy: false,
        upgrade: { level: 4, remaining, qualified },
      },
    })
    const panel = root.querySelector('.town-service')
    expect(panel.textContent).toContain('Niveau actuel 3')
    expect(panel.querySelector('[data-service-buy]').textContent).toBe(
      'Passer au niveau 4',
    )
    expect(panel.querySelector('[role=status]').textContent).toBe(message)
  },
)

it.each([
  ['fr', 'Machines de guerre', 'Niveau 2', 'Aucune machine équipée.'],
  ['en', 'War machines', 'Level 2', 'No equipped war machines.'],
])(
  'groups the equipped war machines and their stats in %s',
  (language, label, level, empty) => {
    localeSession.language = language
    const { root } = createPlayRoot()
    const command = vi.fn()
    const equipment = createHeroEquipment({ root, command })
    const hero = { id: 21, name: 'Orrin', owned: true }
    const update = (warMachines, picked, turn = true) =>
      equipment.update({
        mode: 'hero',
        turn,
        heroWindow: { ...hero, warMachines, picked },
      })
    const tab = () => panel.querySelector('[data-hero-tab="war-machines"]')
    const grid = () => panel.querySelector('.hero-equipment-grid')

    update(undefined)
    const panel = screen.getByLabelText('Hero equipment')
    expect(tab()).toBeNull()
    const machines = [
      {
        name: 'Ballista',
        level: 2,
        stats: { baseHealth: 300, damagePercent: 160 },
      },
      {
        name: 'First Aid Tent',
        level: 2,
        stats: { baseHealth: 175, healing: 180 },
      },
      {
        name: 'Ammo Cart',
        level: 2,
        stats: { baseHealth: 110, manaPerRound: 2 },
      },
    ]
    update(machines, { name: 'Ring' })
    expect(tab().disabled).toBe(true)
    update(machines)
    expect(tab().textContent).toBe(label)
    tab().click()
    expect(grid().getAttribute('aria-label')).toBe(label)
    expect(grid().textContent).toContain(level)
    for (const value of ['300', '160%', '175', '180', '110'])
      expect(grid().textContent).toContain(value)
    expect(grid().querySelectorAll('h3')).toHaveLength(3)
    expect(command).not.toHaveBeenCalled()
    const newMachines = [
      { ...machines[0], artifact: 4, active: true, count: 2 },
      { name: 'Catapult', artifact: 3, active: false, fieldOnly: true },
    ]
    update(newMachines, undefined, false)
    const toggle = (artifact) =>
      grid().querySelector(`[data-war-machine="${artifact}"]`)
    expect(toggle(3).disabled).toBe(true)
    update(newMachines)
    toggle(3).focus()
    toggle(3).click()
    expect(command).toHaveBeenLastCalledWith(117, 21, 3, 1)
    update([newMachines[0], { ...newMachines[1], active: true }])
    expect(document.activeElement).toBe(toggle(3))
    toggle(4).click()
    expect(command).toHaveBeenLastCalledWith(117, 21, 4, 0)
    update([])
    expect(grid().textContent).toContain(empty)
    update(undefined)
    expect(panel.dataset.inventory).toBe('army')
  },
)
