import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let application

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  application = document.querySelector('#mobile-app')
  setElementSize(application, 390, 844)
  setElementSize(application.querySelector('.mobile-top'), 390, 48)
  setElementSize(application.querySelector('.mobile-nav'), 390, 56, 788, 0)
  setElementSize(application.querySelector('#mobile-scene'), 390, 620, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const navigationButton = (action) =>
  application.querySelector(`.mobile-nav [data-ui="${action}"]`)

it.each([
  ['en', 'Rooms and invitations', 'Mobile view'],
  ['fr', 'Salons et invitations', 'Vue mobile'],
])(
  'returns from the classic online lobby to the same mobile room list in %s',
  (language, heading, returnLabel) => {
    localeSession.language = language
    const runtime = environment.runtime
    runtime._vcmiOnlineRoomAction = vi.fn()
    const browser = {
      mode: 'online-lobby',
      onlinePage: 'browser',
      onlineCanCreate: true,
      onlineAccount: 'Guest',
    }
    try {
      sendState(browser, environment)
      const panel = application.querySelector('.online-lobby')
      expect(panel.isConnected).toBe(true)
      expect(panel.querySelector('h2').textContent).toBe(heading)

      panel.querySelector('[data-room-action="classic"]').click()
      sendState(browser, environment)
      expect(application.querySelector('.online-lobby')).toBeNull()
      const mobileView = navigationButton('online-mobile')
      expect(mobileView.textContent).toBe(returnLabel)
      mobileView.click()

      expect(application.querySelector('.online-lobby')).toBe(panel)
      expect(panel.querySelector('[data-online-account]').textContent).toBe(
        'Guest',
      )
      expect(runtime._vcmiOnlineRoomAction).not.toHaveBeenCalled()
    } finally {
      delete runtime._vcmiOnlineRoomAction
      sendState({ mode: 'map' }, environment)
    }
  },
)

it.each([
  ['en', 'Already waited', 'Wait'],
  ['fr', 'Déjà attendu', 'Attendre'],
])(
  'prevents a second wait until the native battle allows it in %s',
  (language, unavailable, available) => {
    localeSession.language = language
    vi.advanceTimersByTime(600)
    sendState({ mode: 'map' }, environment)
    const ready = buildRichBattleState()
    const command = environment.runtime._vcmiMobileCommand
    sendState({ ...ready, canWait: false }, environment)
    command.mockClear()
    const wait = () => navigationButton('wait')
    expect(wait().textContent).toContain(unavailable)
    expect(wait().disabled).toBe(true)
    wait().click()
    expect(command).not.toHaveBeenCalled()

    const round = ready.round + 1
    sendState({ ...ready, round }, environment)
    expect(wait().textContent).toContain(available)
    expect(wait().disabled).toBe(false)
    command.mockClear()
    wait().click()
    expect(command).toHaveBeenCalledExactlyOnceWith(
      12,
      ready.activeStack,
      round,
      0,
      0,
      0,
    )
  },
)

it('opens English battle inspection and routes an inspected stack to the engine', () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  const battle = buildRichBattleState()
  sendState(battle, environment)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  navigationButton('battle-inspect').click()
  const sheet = application.querySelector('.mobile-sheet')
  expect(sheet.querySelector('h2').textContent).toBe('Inspect creatures')
  const target = sheet.querySelector('[data-inspect-stack="2"]')
  expect(target.textContent).toContain('Gobelin')
  target.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(114, 2, 0, 0, 0, 0)
  sheet.querySelector('[data-ui="close-sheet"]').click()
})

it('routes the English fort return control to the native castle', () => {
  localeSession.language = 'en'
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  sendState({ mode: 'dialog', dialogKind: 'fort' }, environment)
  const back = navigationButton('back')
  expect(back.textContent).toContain('Back to castle')
  back.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)
})

it('waits for the tavern to be built before issuing its native command', () => {
  localeSession.language = 'fr'
  const command = environment.runtime._vcmiMobileCommand
  const town = {
    mode: 'town',
    townName: 'Steadwick',
    armyTownId: 7,
    turn: true,
    buildings: [{ id: 8, key: 'core:tavern', built: false }],
  }
  sendState(town, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(900)
  environment.runFrame(920)
  command.mockClear()

  navigationButton('recruit-heroes').click()
  expect(application.querySelector('.toast-mobile').textContent).toBe(
    'Construis une taverne pour recruter des héros.',
  )
  expect(command).not.toHaveBeenCalled()

  sendState(
    {
      ...town,
      buildings: [{ ...town.buildings[0], built: true }],
    },
    environment,
  )
  navigationButton('recruit-heroes').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(39, 8, 0, 0, 0, 0)
})

it('opens the first available hero’s army when the map has no selected hero', () => {
  localeSession.language = 'en'
  const command = environment.runtime._vcmiMobileCommand
  const hero = { index: 5, name: 'Orrin', movement: 150 }
  sendState({ mode: 'map', turn: true, heroes: [hero] }, environment)
  command.mockClear()

  const troops = navigationButton('heroes')
  expect(troops.disabled).toBe(false)
  troops.click()
  expect(command.mock.calls).toEqual([
    [4, 5, 0, 0, 0, 0],
    [55, 0, 0, 0, 0, 0],
  ])

  sendState(
    {
      mode: 'hero',
      turn: true,
      heroWindow: { id: 21, name: hero.name, owned: true },
      armies: [{ id: 21, slots: [{ id: 1, name: 'Pikeman', count: 6 }] }],
    },
    environment,
  )
  const sheet = application.querySelector('.hero-equipment-page')
  expect(sheet.dataset.inventory).toBe('army')
  expect(sheet.querySelector('[data-army-slot="0"]').textContent).toContain(
    'Pikeman',
  )
})

it('toggles the English landscape battle camera without issuing a battle order', () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  setElementSize(application, 844, 390)
  setElementSize(application.querySelector('#mobile-scene'), 740, 330, 48, 0)
  sendState(buildRichBattleState(), environment)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  const camera = application.querySelector('[data-ui="battle-view"]')
  expect(camera.textContent).toBe('Zoom in')
  expect(application.dataset.battleCamera).toBe('whole')

  camera.click()
  expect(camera.textContent).toBe('Full view')
  expect(application.dataset.battleCamera).toBe('close')
  expect(camera.getAttribute('aria-pressed')).toBe('false')
  camera.click()
  expect(camera.textContent).toBe('Zoom in')
  expect(application.dataset.battleCamera).toBe('whole')
  expect(camera.getAttribute('aria-pressed')).toBe('true')
  expect(command).not.toHaveBeenCalled()
})

it('returns from the classic marketplace to the English mobile controls', () => {
  localeSession.language = 'en'
  sendState({ mode: 'market', turn: true }, environment)
  const command = environment.runtime._vcmiMobileCommand
  const marketplace = application.querySelector('.market-page')
  expect(marketplace.isConnected).toBe(true)
  command.mockClear()

  marketplace.querySelector('[data-market="classic"]').click()
  expect(application.dataset.marketView).toBe('classic')
  expect(application.querySelector('.market-page')).toBeNull()
  const mobile = navigationButton('market-mobile')
  expect(mobile.textContent).toBe('Mobile view')
  mobile.click()
  expect(application.dataset.marketView).toBe('mobile')
  expect(application.querySelector('.market-page')).toBe(marketplace)
  expect(command).not.toHaveBeenCalled()
})

it('toggles the English portrait camera through the native bridge', () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  setElementSize(application, 390, 844)
  const scene = application.querySelector('#mobile-scene')
  setElementSize(scene, 390, 620, 48, 0)
  sendState(buildRichBattleState(), environment)
  const command = environment.runtime._vcmiMobileCommand
  const button = application.querySelector('[data-ui="battle-view"]')
  expect(button.textContent).toBe('Vertical view')
  command.mockClear()

  button.click()
  expect(button.textContent).toBe('Classic view')
  expect(button.getAttribute('aria-pressed')).toBe('true')
  expect(application.dataset.verticalBattle).toBe('true')
  const context = scene.getContext('2d')
  context.drawImage.mockClear()
  environment.runFrame(1200)
  expect(context.fillRect).toHaveBeenLastCalledWith(0, 0, 390, 620)
  expect(context.drawImage).not.toHaveBeenCalled()
  button.click()
  expect(button.textContent).toBe('Vertical view')
  expect(button.getAttribute('aria-pressed')).toBe('false')
  expect(application.dataset.verticalBattle).toBe('false')
  expect(command.mock.calls).toEqual([
    [95, 1, 0],
    [95, 0, 0],
  ])
})

it('confirms the native commander dialog through its English fallback control', () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  sendState({ mode: 'dialog', dialogKind: 'commander-level-up' }, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(1100)
  environment.runFrame(1120)
  const command = environment.runtime._vcmiMobileCommand
  const confirm = navigationButton('accept')
  expect(confirm?.textContent).toContain('Confirm skill')
  command.mockClear()
  confirm.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(1, 0, 0, 0, 0, 0)
})

it('waits for the marketplace to be present in the town receipt', () => {
  localeSession.language = 'en'
  const town = { mode: 'town', turn: true, townName: 'Steadwick' }
  sendState(town, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(1500)
  environment.runFrame(1520)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  navigationButton('town-market').click()
  expect(application.querySelector('.toast-mobile').textContent).toBe(
    'Build this structure first.',
  )
  expect(command).not.toHaveBeenCalled()

  const marketplace = { id: 8, key: 'core:marketplace', built: true }
  sendState({ ...town, buildings: [marketplace] }, environment)
  navigationButton('town-market').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(39, 8, 0, 0, 0, 0)
})
