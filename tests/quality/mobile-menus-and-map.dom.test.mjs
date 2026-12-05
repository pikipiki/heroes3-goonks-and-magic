import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  mapTwoClicks,
  setMapTwoClicks,
} from '../../web/map-click-preferences.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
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

it.each([
  {
    language: 'fr',
    waiting: 'Tour adverse en cours…',
    route:
      'Trajet choisi · 2 jour(s). Touche à nouveau la même destination pour partir.',
    preview:
      'Touche une case pour voir le trajet, puis la même case pour partir.',
  },
  {
    language: 'en',
    waiting: 'Enemy turn in progress…',
    route: 'Path selected · 2 day(s). Tap the same destination again to move.',
    preview: 'Tap a hex to preview the path, then tap it again to move.',
  },
])(
  'announces the native turn, remaining time and route in $language',
  ({ language, waiting, route, preview }) => {
    const previousLanguage = localeSession.language
    const previousPreference = mapTwoClicks()
    const hint = root.querySelector('.scene-hint')
    try {
      localeSession.language = language
      setMapTwoClicks(true)
      const state = { ...sampleMapState, exchangePartners: [], hasPath: false }
      sendState({ ...state, turn: false, turnRemainingMs: 65_200 }, env)
      expect(hint.textContent).toBe('1:06 · ' + waiting)

      sendState(
        {
          ...state,
          turn: true,
          turnRemainingMs: 100,
          hasPath: true,
          pathTurns: 2,
        },
        env,
      )
      expect(hint.textContent).toBe('0:01 · ' + route)

      sendState({ ...state, turn: true, turnRemainingMs: undefined }, env)
      expect(hint.textContent).toBe(preview)
    } finally {
      localeSession.language = previousLanguage
      setMapTwoClicks(previousPreference)
    }
  },
)

it('mounts mobile shell and navigates home, multiplayer, campaign and lobby menus', async () => {
  const command = env.runtime._vcmiMobileCommand
  expect(root).toBeTruthy()
  vi.advanceTimersByTime(300)
  expect(env.runtime._vcmiMobileEnable).toHaveBeenCalledWith(1)

  const hostedEvent = vi.fn()
  window.addEventListener('goonk-open-hosted-match', hostedEvent)
  root.querySelector('[data-open-multiplayer]').click()
  expect(root.querySelector('.mobile-menu').dataset.kind).toBe('multiplayer')
  root.querySelector('[data-open-hosted-match]').click()
  expect(hostedEvent).toHaveBeenCalledOnce()
  root.querySelector('[data-multiplayer-back]').click()
  expect(root.querySelector('.mobile-menu').dataset.kind).toBe('menu')

  sendState({ mode: 'connecting' })
  expect(root.querySelector('.mobile-menu').dataset.kind).toBe('connecting')

  sendState({ mode: 'campaign' })
  const campaignList = root.querySelector('.campaign-list')
  expect(campaignList.querySelector('[data-campaign]')).toBeNull()
  expect(campaignList.querySelector('p')).not.toBeNull()
  command.mockClear()

  const campaigns = {
    mode: 'campaign',
    campaigns: [{ index: 0, name: 'Long Live the Queen' }],
  }
  sendState(campaigns)
  const campaign = campaignList.querySelector('[data-campaign="0"]')
  expect(campaign.textContent).toBe('Long Live the Queen')
  expect(campaignList.querySelector('p')).toBeNull()
  sendState(campaigns)
  expect(campaignList.querySelector('[data-campaign="0"]')).toBe(campaign)
  expect(command).not.toHaveBeenCalled()
  campaign.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(52, 0, 0, 0, 0, 0)

  sendState({
    mode: 'lobby',
    lobbyReady: true,
    mapsLoading: false,
    allowRandomFaction: true,
    selectedFaction: 0,
    difficulty: 1,
    factions: [{ id: 0, name: 'Castle' }],
    maps: [
      { index: 0, name: 'Small Map', width: 36, castleChoice: false },
      { index: 1, name: 'XL Map', width: 144, castleChoice: true },
    ],
  })
  expect(command).toHaveBeenCalledWith(24, 1, 0, 0, 0, 0)

  const difficulty = root.querySelector('#mobile-difficulty')
  difficulty.value = '2'
  difficulty.dispatchEvent(new Event('change'))
  expect(command).toHaveBeenCalledWith(25, 2, 0, 0, 0, 0)

  const faction = root.querySelector('#mobile-faction-select')
  faction.value = '-1'
  faction.dispatchEvent(new Event('change'))
  expect(command).toHaveBeenCalledWith(37, -1, 0, 0, 0, 0)

  sendState({
    mode: 'load',
    lobbyReady: true,
    selectedIndex: 0,
    selectedMap: 'goonk-auto',
    maps: [{ index: 0, name: 'goonk-auto', file: 'saves/goonk-auto.vsgm1' }],
  })
  expect(root.querySelector('[data-delete-solo-autosave]').hidden).toBe(false)
})

it('reuses launch status until the requested screen is ready and then unmounts it', () => {
  const status = () => root.querySelector('.menu-launch-status')
  const command = env.runtime._vcmiMobileCommand
  sendState({ mode: 'menu' }, env)
  command.mockClear()
  expect(status()).toBeNull()
  root.querySelector('[data-action="23"]').click()
  const waiting = status()
  expect(waiting.querySelector('[role=progressbar]')).not.toBeNull()
  expect(command).toHaveBeenCalledExactlyOnceWith(23, 0, 0, 0, 0, 0)

  sendState({ mode: 'connecting', launchAction: 23 }, env)
  expect(status()).toBe(waiting)
  sendState({ mode: 'load', lobbyReady: true }, env)
  expect(status()).toBeNull()

  sendState({ mode: 'menu' }, env)
  root.querySelector('[data-action="20"]').click()
  expect(status()).not.toBeNull()
  expect(status()).not.toBe(waiting)
  sendState({ mode: 'dialog', dialogKind: 'message' }, env)
  expect(status()).toBeNull()
})

it('handles map actions, sheets, pointers, overview and wake lifecycle', () => {
  sendState(sampleMapState, env)

  root.querySelector('[data-ui="move"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(2, 0, 0, 0, 0, 0)

  root.querySelector('[data-ui="towns"]').click()
  expect(root.dataset.sheet).toBe('towns')
  root.querySelector('.sheet-body button').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(5, 0, 0, 0, 0, 0)

  root.querySelector('[data-ui="hero-exchange"]').click()
  expect(root.dataset.sheet).toBe('exchange-partner')
  root.querySelector('.sheet-body button').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(91, 2, 0, 0, 0, 0)

  root.querySelector('[data-ui="center-town"]').click()
  expect(root.dataset.sheet).toBe('town-focus')
  root.querySelector('[data-ui="close-sheet"]').click()

  root.querySelector('[data-ui="overview"]').click()
  root.querySelector('[data-ui="zoom-in"]').click()
  root.querySelector('[data-ui="zoom-out"]').click()
  root.querySelector('[data-ui="center"]').click()
  root.querySelector('[data-ui="endturn"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(3, 0, 0, 0, 0, 0)

  root.dispatchEvent(new Event('goonk-open-army'))
  expect(root.dataset.sheet).toBe('army')
  root.querySelector('[data-ui="close-sheet"]').click()

  vi.advanceTimersByTime(2100)
  env.runFrame(2200)
  const scene = root.querySelector('#mobile-scene')
  scene.setPointerCapture = vi.fn()
  scene.hasPointerCapture = vi.fn(() => false)
  const gestures = [
    ['pointerdown', 120, 180],
    ['pointermove', 122, 182],
    ['pointerup', 122, 182],
  ]
  for (const [type, clientX, clientY] of gestures) {
    const pointer = new MouseEvent(type, { clientX, clientY, bubbles: true })
    pointer.pointerId = 1
    scene.dispatchEvent(pointer)
  }
  expect(env.runtime._vcmiMobilePointer).toHaveBeenCalled()

  const overview = root.querySelector('#mobile-overview')
  const overviewPointer = env.runtime._vcmiMobilePointer
  overviewPointer.mockClear()
  overview.dispatchEvent(
    new MouseEvent('pointerdown', { clientX: 50, clientY: 50, bubbles: true }),
  )
  expect(overviewPointer).toHaveBeenCalledExactlyOnceWith(640, 27, 5)
  overview.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
  )
  expect(overviewPointer).toHaveBeenCalledTimes(2)
  expect(overviewPointer).toHaveBeenLastCalledWith(
    expect.any(Number),
    expect.any(Number),
    5,
  )

  window.dispatchEvent(new Event('resize'))
  window.dispatchEvent(new Event('focus'))
  vi.advanceTimersByTime(600)
})

it('ends only the active turn and restores the map from the world view', () => {
  const command = env.runtime._vcmiMobileCommand
  sendState({ ...sampleMapState, turn: false }, env)
  command.mockClear()
  const endTurn = () => root.querySelector('[data-ui="endturn"]')
  expect(endTurn().disabled).toBe(true)
  endTurn().click()
  expect(command).not.toHaveBeenCalled()

  sendState({ ...sampleMapState, worldView: true }, env)
  expect(endTurn().disabled).toBe(false)
  root.querySelector('[data-ui="center"]').click()
  endTurn().click()
  expect(command.mock.calls).toEqual([
    [87, 0, 0, 0, 0, 0],
    [3, 0, 0, 0, 0, 0],
  ])
})

it('centers directly on a single castle and waits for a choice when there are two', () => {
  const command = env.runtime._vcmiMobileCommand
  const centerTown = () => root.querySelector('[data-ui="center-town"]')
  sendState({ ...sampleMapState, towns: [sampleMapState.towns[1]] }, env)
  command.mockClear()
  centerTown().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(56, 1, 0, 0, 0, 0)
  expect(root.dataset.sheet).not.toBe('town-focus')

  sendState(sampleMapState, env)
  command.mockClear()
  centerTown().click()
  expect(root.dataset.sheet).toBe('town-focus')
  expect(command).not.toHaveBeenCalled()
  const towns = [...root.querySelectorAll('.sheet-body .mobile-card')]
  expect(towns.map((town) => town.textContent)).toEqual([
    'Steadwick',
    'Brettonia',
  ])
  towns[1].click()
  expect(command).toHaveBeenCalledExactlyOnceWith(56, 1, 0, 0, 0, 0)
  expect(root.dataset.sheet).not.toBe('town-focus')
})

it('waits for native readiness before a host can resume an online match', () => {
  const command = env.runtime._vcmiMobileCommand
  const actions = root.querySelector('.mobile-nav')
  const control = (name) => actions.querySelector(`[data-ui="${name}"]`)
  const onlineRoom = {
    mode: 'online-lobby',
    onlineMatch: true,
    onlineLoading: true,
    selectedMap: 'Duel',
  }

  sendState({ ...onlineRoom, onlineHost: false })
  expect(control('begin')).toBeNull()
  expect(control('online-save')).toBeNull()
  expect(control('back')).not.toBeNull()

  sendState({ ...onlineRoom, onlineHost: true, onlineCanResume: false })
  expect(control('begin').textContent).toContain('Reprendre')
  expect(control('begin').disabled).toBe(true)
  expect(control('online-save')).toBeNull()
  expect(control('online-timer')).toBeNull()
  command.mockClear()
  control('begin').click()
  expect(command).not.toHaveBeenCalled()

  sendState({
    ...onlineRoom,
    onlineHost: true,
    onlineCanResume: true,
    onlineSaveAvailable: true,
  })
  expect(control('begin').disabled).toBe(false)
  expect(control('online-save')).not.toBeNull()
  control('begin').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(22, 0, 0, 0, 0, 0)
})
