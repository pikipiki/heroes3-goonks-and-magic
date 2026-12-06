import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv()
  vi.stubGlobal('CSS', { escape: String })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  env.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const towns = [
  { index: 4, name: 'Sainte-Croix' },
  { index: 7, name: 'Steadwick' },
]
const map = { mode: 'map', turn: true, heroName: 'Catherine', towns }
const pikeman = { id: 1, name: 'Piquier', count: 8, icon: 'pikeman.png' }
const armies = [
  { id: 0, name: 'Garnison', slots: [pikeman] },
  { id: 1, name: 'Catherine', slots: [] },
]
const town = { mode: 'town', turn: true, armyTownId: 7, armies }

function closePanel() {
  root.querySelector('[data-ui="close-sheet"]').click()
}

function receiveState(state) {
  sendState(state, env)
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  env.runFrame(520)
}

function chooseTown(action, name) {
  root.querySelector(`[data-ui="${action}"]`).click()
  const options = [...root.querySelectorAll('.sheet-body .mobile-card')]
  expect(options.map((option) => option.textContent)).toEqual(
    towns.map((entry) => entry.name),
  )
  options.find((option) => option.textContent === name).click()
}

function armySlot(army, slot) {
  return root.querySelector(`[data-army="${army}"][data-slot="${slot}"]`)
}

it('distinguishes entering a selected castle from centering the map on it', () => {
  receiveState(map)
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  chooseTown('towns', 'Steadwick')
  expect(command).toHaveBeenCalledExactlyOnceWith(5, 7, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()

  command.mockClear()
  chooseTown('center-town', 'Sainte-Croix')
  expect(command).toHaveBeenCalledExactlyOnceWith(56, 4, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()

  vi.advanceTimersByTime(2000)
  receiveState({ ...map, towns: [towns[1]] })
  command.mockClear()
  root.querySelector('[data-ui="towns"]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(5, 7, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()

  for (const emptyTowns of [[], undefined]) {
    receiveState(town)
    receiveState({ ...map, towns: emptyTowns })
    command.mockClear()
    root.querySelector('[data-ui="towns"]').click()
    expect(root.querySelector('.sheet-body').textContent).toContain(
      'Aucun élément disponible',
    )
    expect(command).not.toHaveBeenCalled()
    closePanel()
  }
})

it('rechecks the chosen exchange partner against the current engine state', () => {
  const partners = [
    { id: 9, name: 'Orrin' },
    { id: 13, name: 'Cuthbert' },
  ]
  const command = env.runtime._vcmiMobileCommand
  receiveState({ ...map, exchangePartners: partners })
  root.querySelector('[data-ui="hero-exchange"]').click()
  const obsolete = root.querySelector('.sheet-body .mobile-card')
  receiveState({ ...map, exchangePartners: partners.slice(1) })
  command.mockClear()
  obsolete.click()
  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.sheet).toBeUndefined()

  receiveState({ ...map, exchangePartners: partners })
  root.querySelector('[data-ui="hero-exchange"]').click()
  root.querySelectorAll('.sheet-body .mobile-card')[1].click()
  expect(command).toHaveBeenCalledExactlyOnceWith(91, 13, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()
})

it('drops an exchange choice when the turn ends before the player selects it', () => {
  const partners = [
    { id: 9, name: 'Orrin' },
    { id: 13, name: 'Cuthbert' },
  ]
  receiveState({ ...map, exchangePartners: partners })
  root.querySelector('[data-ui="hero-exchange"]').click()
  const option = root.querySelector('.sheet-body .mobile-card')
  expect(option.textContent).toBe('Orrin')

  receiveState({ ...map, turn: false, exchangePartners: partners })
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  option.click()
  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.sheet).toBeUndefined()

  receiveState({ ...map, exchangePartners: [partners[0]] })
  root.querySelector('[data-ui="hero-exchange"]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(91, 9, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()
})

it('routes the hero army’s management action to native deployment on confirmation', () => {
  receiveState(map)
  const command = env.runtime._vcmiMobileCommand
  const heroId = 7
  const initial = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: heroId, name: 'Catherine', owned: true },
    armies: [{ id: heroId, name: 'Catherine', slots: [pikeman] }],
    troopDeployment: {
      heroId,
      revision: 1,
      origin: [5, 5],
      troops: [{ slot: 0, name: pikeman.name, count: 8, maximum: 7 }],
      targets: [
        { direction: 0, x: 5, y: 4, available: true },
        { direction: 1, x: 6, y: 4, available: false },
      ],
    },
  }
  receiveState(initial)
  const hero = root.querySelector('.hero-equipment-page')
  hero.querySelector('[data-hero-tab=army]').click()
  hero.querySelector('[data-army-slot="0"]').click()
  command.mockClear()
  hero.querySelector('[data-hero-manage-troops]').click()

  const actions = root.querySelector('.troop-actions-page')
  const leave = actions.querySelector('[data-troop-action=leave]')
  expect(leave.disabled).toBe(false)
  leave.click()
  expect(actions.isConnected).toBe(false)
  expect(command).not.toHaveBeenCalled()

  const deployment = root.querySelector('.troop-deployment-page')
  const confirm = deployment.querySelector('[data-deploy-confirm]')
  expect(confirm.disabled).toBe(true)
  expect(deployment.querySelector('[data-deploy-direction="1"]').disabled).toBe(
    true,
  )
  deployment.querySelector('[data-deploy-direction="0"]').click()
  confirm.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(110, heroId, 0, 1, 0, 0)

  const confirmed = structuredClone(initial)
  confirmed.troopDeployment.revision = 2
  confirmed.armies[0].slots[0].count = 7
  receiveState(confirmed)
  expect(deployment.isConnected).toBe(false)
  expect(hero.querySelector('[data-army-slot="0"]').textContent).toContain('7')
})

it('waits for the native window token before painting the new map frame', () => {
  vi.stubGlobal('goonkNativeWindowToken', 21)
  const scene = root.querySelector('#mobile-scene')
  const context = scene.getContext('2d')
  try {
    context.drawImage.mockClear()
    receiveState({ ...map, windowToken: 20 })
    expect(context.drawImage).not.toHaveBeenCalled()

    receiveState({ ...map, windowToken: 21 })
    expect(context.drawImage).toHaveBeenCalled()
    expect(context.drawImage.mock.calls[0][0]).toBe(env.canvas)

    context.drawImage.mockClear()
    window.goonkNativeWindowToken = 22
    env.runFrame(540)
    expect(context.drawImage).not.toHaveBeenCalled()

    delete window.goonkNativeWindowToken
    env.runFrame(560)
    expect(context.drawImage).toHaveBeenCalled()
    expect(context.drawImage.mock.calls[0][0]).toBe(env.canvas)
  } finally {
    delete window.goonkNativeWindowToken
  }
})

it('uses the HD canvas for Adibou and falls back when a native portrait fails', () => {
  receiveState(map)
  const adibou = { ...pikeman, id: 190, key: 'goonk:adibou', name: 'Adibou' }
  const nativeUnit = { ...pikeman, key: 'custom:guard', name: 'Guard' }
  const hero = { id: 7, name: 'Catherine', owned: true }
  receiveState({
    mode: 'hero',
    turn: true,
    heroWindow: hero,
    armies: [{ id: hero.id, slots: [adibou, nativeUnit] }],
  })
  root.querySelector('[data-hero-tab="army"]').click()
  const selectedArmy = root.querySelector('.hero-equipment-page')
  const adibouCard = selectedArmy.querySelector('[data-army-slot="0"]')
  const guardCard = selectedArmy.querySelector('[data-army-slot="1"]')
  expect(adibouCard.querySelector('canvas').getAttribute('aria-label')).toBe(
    'Adibou',
  )
  expect(adibouCard.querySelector('img')).toBeNull()
  const picture = guardCard.querySelector('img[data-native-portrait]')
  expect(picture.getAttribute('src')).toBe('/assets/sprites2x/pikeman.png')
  picture.dispatchEvent(new Event('error'))
  expect(picture.isConnected).toBe(false)
  expect(guardCard.querySelector('canvas').getAttribute('aria-label')).toBe(
    'Guard',
  )
})

it('keeps the army panel and restores focus after the engine confirms a move', () => {
  receiveState(town)
  root.querySelector('[data-ui="army"]').click()
  const command = env.runtime._vcmiMobileCommand
  const panel = root.querySelector('.sheet-body').firstElementChild
  const dialog = root.querySelector('.mobile-sheet')
  command.mockClear()
  armySlot(0, 0).click()
  armySlot(1, 2).click()
  expect(command).toHaveBeenCalledExactlyOnceWith(10, 0, 0, 1, 2, 0)
  expect(dialog.getAttribute('aria-busy')).toBe('true')

  receiveState({
    ...town,
    armies: [
      { ...armies[0], slots: [] },
      { ...armies[1], slots: [null, null, pikeman] },
    ],
  })
  expect(root.querySelector('.sheet-body').firstElementChild).toBe(panel)
  expect(dialog.hasAttribute('aria-busy')).toBe(false)
  expect(document.activeElement).toBe(armySlot(1, 2))
  expect(armySlot(1, 2).textContent).toContain('Piquier')
  closePanel()
})

it('reports when the engine fails to acknowledge a bulk transfer or a move', () => {
  receiveState(town)
  root.querySelector('[data-ui="army"]').click()
  const dialog = root.querySelector('.mobile-sheet')
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  root.querySelectorAll('.army-transfer-all')[1].click()
  expect(command).toHaveBeenCalledExactlyOnceWith(58, 0, 1, 0, 0, 0)
  expect(dialog.getAttribute('aria-busy')).toBe('true')
  vi.advanceTimersByTime(8000)
  expect(dialog.hasAttribute('aria-busy')).toBe(false)
  expect(root.querySelector('.toast-mobile').textContent).toContain(
    'Vérifie les emplacements disponibles',
  )

  armySlot(0, 0).click()
  armySlot(1, 3).click()
  expect(command).toHaveBeenLastCalledWith(10, 0, 0, 1, 3, 0)
  vi.advanceTimersByTime(8000)
  expect(dialog.hasAttribute('aria-busy')).toBe(false)
  expect(root.querySelector('.toast-mobile').textContent).toContain(
    'Vérifie la destination',
  )
  closePanel()
})

it('replaces the town army when the visiting hero leaves or returns', () => {
  receiveState(town)
  root.querySelector('[data-ui="army"]').click()
  const command = env.runtime._vcmiMobileCommand
  const body = root.querySelector('.sheet-body')
  const previous = body.querySelector('.army-panel')
  armySlot(0, 0).click()
  armySlot(0, 0).focus()
  expect(armySlot(0, 0).getAttribute('aria-pressed')).toBe('true')
  command.mockClear()

  receiveState({ ...town, armies: [armies[0]] })

  expect(previous.isConnected).toBe(false)
  expect(body.querySelectorAll('.army-panel')).toHaveLength(1)
  expect(body.querySelector('.army-absent')).not.toBeNull()
  expect(armySlot(1, 0)).toBeNull()
  expect(body.querySelector('.army-transfer-all').disabled).toBe(true)
  expect(armySlot(0, 0).getAttribute('aria-pressed')).toBe('false')
  expect(document.activeElement).toBe(armySlot(0, 0))

  receiveState(town)

  expect(body.querySelectorAll('.army-panel')).toHaveLength(1)
  expect(body.querySelector('.army-absent')).toBeNull()
  expect(armySlot(1, 0)).not.toBeNull()
  expect(body.querySelectorAll('.army-transfer-all')[1].disabled).toBe(false)
  expect(document.activeElement).toBe(armySlot(0, 0))
  expect(command).not.toHaveBeenCalled()
  closePanel()
})
