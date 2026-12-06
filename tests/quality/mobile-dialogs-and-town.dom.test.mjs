import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

function fireDynamicButton(uiName) {
  const button = document.createElement('button')
  button.dataset.ui = uiName
  root.append(button)
  button.click()
  button.remove()
}

async function clickDialogButton(label) {
  const dialog = document.querySelector('.MuiDialog-root [role="dialog"]')
  const buttons = [...dialog.querySelectorAll('button')]
  buttons.find((button) => button.textContent.trim() === label).click()
  await vi.advanceTimersByTimeAsync(500)
}

function flushTownTransition() {
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  env.runFrame(520)
}

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  window.goonkAssetURLs.push({
    path: '/sprites/archer.png',
    url: '/assets/sprites/archer.png',
  })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('.mobile-top'), 390, 48)
  setElementSize(root.querySelector('.mobile-nav'), 390, 56, 788, 0)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
  setElementSize(root.querySelector('#mobile-overview'), 240, 240, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.innerHTML = ''
})

it('handles lobby map switches, autosave deletion prompts, and launch retry states', async () => {
  sendState({
    mode: 'lobby',
    lobbyReady: true,
    mapsLoading: false,
    selectedMap: 'Map <A>',
    factions: [{ id: 0, name: 'Castle & Friends' }],
    selectedFaction: 0,
    difficulty: 1,
    maps: [
      { index: 0, name: 'Map <A>', width: 36, castleChoice: false },
      { index: 1, name: 'Map "B"', width: 72, castleChoice: true },
    ],
  })
  const mapSelect = root.querySelector('#mobile-map-select')
  mapSelect.value = '1'
  mapSelect.dispatchEvent(new Event('change'))
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(24, 1, 0, 0, 0, 0)

  sendState({
    mode: 'load',
    lobbyReady: true,
    selectedIndex: 0,
    selectedMap: 'goonk-auto',
    maps: [{ index: 0, name: 'goonk-auto', file: 'saves/goonk-auto.vsgm1' }],
  })
  const deleteBtn = root.querySelector('[data-delete-solo-autosave]')
  deleteBtn.click()
  expect(deleteBtn.disabled).toBe(true)
  deleteBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(
    document.querySelectorAll('.MuiDialog-root [role="dialog"]'),
  ).toHaveLength(1)
  await clickDialogButton('Annuler')
  expect(deleteBtn.disabled).toBe(false)

  deleteBtn.click()
  await clickDialogButton('Supprimer')
  await clickDialogButton('Fermer')
  expect(deleteBtn.disabled).toBe(false)

  window.goonkOnlineConfigured = false
  window.goonkHostedAlerts = false
  sendState({ mode: 'menu' })
  expect(root.querySelector('[data-open-multiplayer]').hidden).toBe(true)

  root.querySelector('[data-action="20"]').click()
  vi.advanceTimersByTime(26000)
  expect(root.querySelector('[data-ui="restart-launch"]')).not.toBeNull()
})

function buildMapState() {
  return {
    mode: 'map',
    turn: true,
    worldView: true,
    heroId: 1,
    heroName: '',
    hasPath: false,
    day: 7,
    week: 2,
    month: 1,
    weeklyRecruitsAvailable: true,
    heroes: [
      { index: 0, name: 'Catherine', movement: 1200, maxMovement: 1500 },
      { index: 1, name: 'Orrin', movement: 900, maxMovement: 1500 },
    ],
    towns: [{ index: 0, name: 'Steadwick' }],
    exchangePartners: [{ id: 9, name: 'Orrin' }],
    armies: [
      {
        id: 1,
        name: 'Catherine',
        slots: [
          { id: 1, name: 'Pikeman', count: 10, icon: 'pikeman.png' },
          { id: 2, name: 'Archer', count: 5, icon: 'archer.png' },
        ],
      },
      { id: 2, name: 'Steadwick', slots: [] },
    ],
  }
}

it('handles map worldView, hero shortcuts, weekly recruits, and army sheet callbacks', () => {
  const mapState = buildMapState()
  sendState(mapState, env)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(4, 0, 0, 0, 0, 0)
  expect(root.querySelector('[data-ui="overview"]').textContent).toBe(
    'Quitter la vue',
  )
  root.querySelector('[data-ui="overview"]').click()
  root.querySelector('[data-ui="center"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(87, 0, 0, 0, 0, 0)

  sendState({ ...mapState, worldView: false, heroName: 'Catherine' }, env)
  root.querySelector('[data-hero-index="1"]')?.click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(4, 1, 0, 0, 0, 0)
  root.querySelector('[data-ui="towns"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(5, 0, 0, 0, 0, 0)
  root.querySelector('[data-ui="hero-exchange"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(91, 9, 0, 0, 0, 0)
  root.querySelector('[data-ui="center-town"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(56, 0, 0, 0, 0, 0)
  root.dispatchEvent(new Event('goonk-open-army'))
  expect(root.dataset.sheet).toBe('army')
  root.querySelector('[data-ui="center"]').click()
  expect(root.dataset.sheet).toBeUndefined()
  root.querySelector('[data-ui="heroes"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(55, 0, 0, 0, 0, 0)

  fireDynamicButton('save')
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(7, 0, 0, 0, 0, 0)
  fireDynamicButton('weekly-recruits')
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(88, 1, 0, 0, 0, 0)
  root.querySelector('[data-ui="close-sheet"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(88, 0, 0, 0, 0, 0)

  root.dispatchEvent(new Event('goonk-open-army'))
  const brokenImg = document.createElement('img')
  brokenImg.dataset.nativePortrait = '2'
  brokenImg.alt = 'Archer'
  root.append(brokenImg)
  brokenImg.dispatchEvent(new Event('error'))
  brokenImg.remove()

  sendState(
    {
      ...mapState,
      worldView: false,
      heroName: 'Catherine',
      armies: [
        {
          id: 1,
          name: 'Catherine',
          slots: [{ id: 1, name: 'Pikeman', count: 12, icon: 'pikeman.png' }],
        },
      ],
    },
    env,
  )
  sendState({ mode: 'creature', creatureUnit: { id: 1, name: 'Pikeman' } }, env)
  sendState({ ...mapState, worldView: false, heroName: 'Catherine' }, env)
  expect(root.dataset.sheet).toBe('army')
  root.querySelector('[data-ui="close-sheet"]').click()
  vi.advanceTimersByTime(3000)
})

it('buys through the recruitment hall and validates standalone dwelling recruitment', () => {
  const townState = {
    mode: 'town',
    turn: true,
    townName: 'Steadwick',
    townFaction: 'core:castle',
    armyTownId: 10,
    openTownHall: true,
    buildings: [
      { id: 1, key: 'core:tavern', name: 'Taverne', built: false, state: 2 },
      { id: 5, key: 'core:guardhouse', name: 'Caserne', built: false },
    ],
    armies: [{ id: 10, slots: [{ id: 1, name: 'Pikeman', count: 4 }] }],
    recruits: [],
  }
  sendState(townState, env)
  flushTownTransition()
  root.querySelector('[data-ui="sheet-back"]').click()
  root.querySelector('[data-ui="recruit-heroes"]').click()
  expect(root.querySelector('.toast-mobile').textContent).toContain('interdite')

  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  root.querySelector('[data-ui="town-fort"]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(54, 0, 0, 0, 0, 0)

  const hallTroop = { level: 1, id: 1, name: 'Pikeman', count: 5, built: true }
  sendState(
    {
      ...townState,
      mode: 'fort',
      fortFamilies: [{ level: 1, count: 5, variants: [hallTroop] }],
    },
    env,
  )
  command.mockClear()
  root.querySelector('[data-hall-buy]').click()
  expect(command.mock.calls).toEqual([
    [60, 1, 1, 0, 0, 0],
    [61, 1, 1, 1, 0, 0],
  ])

  sendState(
    {
      mode: 'recruit',
      turn: true,
      recruitAmount: 3,
      recruitMaximum: 5,
      recruitUnit: { id: 1, name: 'Pikeman', description: 'Garde loyal.' },
    },
    env,
  )
  expect(root.querySelector('.recruit-description').textContent).toContain(
    'Garde loyal.',
  )

  root.querySelector('#recruit-number').value = '99'
  root.querySelector('[data-ui="confirm-recruit"]').click()
  expect(root.querySelector('.toast-mobile').textContent).toContain('entre 1')
  root.querySelector('#recruit-number').value = '2'
  root.querySelector('[data-ui="confirm-recruit"]').click()

  sendState(
    {
      ...townState,
      openTownHall: false,
      armies: [{ id: 10, slots: [{ id: 1, name: 'Pikeman', count: 6 }] }],
    },
    env,
  )
  flushTownTransition()
  expect(root.querySelector('.toast-mobile').textContent).toContain(
    'Recrutement confirmé',
  )
})

it('handles online resume, classic exchange, dialog modes, and shortcut buttons', () => {
  sendState({
    mode: 'online-lobby',
    onlineMatch: true,
    onlineHost: true,
    onlineLoading: true,
    onlineSaveAvailable: true,
    onlineCanResume: true,
    selectedMap: 'Duel',
  })
  root.querySelector('[data-ui="online-save"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(80, 0, 0, 0, 0, 0)

  sendState(
    {
      mode: 'hero-exchange',
      turn: true,
      heroExchange: {
        classicOnly: true,
        heroes: [
          { id: 1, name: 'Lys', owned: true, army: { slots: [] }, slots: [] },
          { id: 2, name: 'Orrin', owned: true, army: { slots: [] }, slots: [] },
        ],
      },
    },
    env,
  )
  root.querySelector('[data-ui="exchange-close"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(93, 0, 0, 0, 0, 0)

  for (const kind of ['fort', 'commander', 'blacksmith', 'thieves-guild']) {
    sendState({ mode: 'dialog', dialogKind: kind }, env)
  }
  for (const mode of ['hero', 'fort', 'custom-unknown'])
    sendState({ mode }, env)
  const actions =
    'presentation-back market-mobile online-mobile online-scenario hero-mobile hero-back commander-mobile'
  for (const uiName of actions.split(' ')) fireDynamicButton(uiName)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(43, 0, 0, 0, 0, 0)
})
