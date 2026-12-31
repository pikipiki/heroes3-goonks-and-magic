import { required } from '../../src/browser/required-value.mts'
import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { sendState, setElementSize } from './mobile-fixtures.mts'
import { marketFrame } from './market-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import { gameNavigation, playerControls } from './mobile-user-fixtures.mts'

import type { SceneDrawing } from './mobile-fixtures.types.mts'
import type { GameFixture } from './mobile-game-fixtures.mts'

let environment: GameFixture['env']
let application: GameFixture['root']
let scene: GameFixture['scene']
let navigation: GameFixture['player']

beforeAll(async () => {
  const game = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = game.env
  application = game.root
  scene = game.scene
  navigation = playerControls(game.navigation)
})

afterAll(() => closeGame(environment))

const navigationArea = () => gameNavigation(application)

const lobby = () => screen.queryByRole('region', { name: /invitations$/u })

const lobbyControls = () => playerControls(required(lobby(), 'lobby'))

const cameraName = 'Changer la vue du combat'

const marketPage = () =>
  screen.queryByRole('heading', { name: /Market/u })?.closest('section') ?? null

const toast: (message: string) => HTMLElement | null = (message) =>
  within(application).queryByText(message)

it.each([
  ['en', 'Rooms and invitations', 'Mobile view', /Classic/u],
  ['fr', 'Salons et invitations', 'Vue mobile', /classique/iu],
] satisfies ['en' | 'fr', string, string, RegExp][])(
  'returns from the classic online lobby to the same mobile room list in %s',
  async (language, heading, returnLabel, classicLabel) => {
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

      const opened = required(lobby(), 'lobby')

      expect(
        within(opened).getByRole('heading', { name: heading }),
      ).toBeTruthy()

      await lobbyControls().choose(required(lobby(), 'lobby'), classicLabel)
      sendState(browser, environment)

      expect(lobby()).toBeNull()

      await navigation.press(returnLabel)

      expect(lobby()).toBe(opened)
      expect(within(application).getByText('Guest')).toBeTruthy()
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
] satisfies ['en' | 'fr', string, string][])(
  'prevents a second wait until the native battle allows it in %s',
  async (language, unavailable, available) => {
    localeSession.language = language
    vi.advanceTimersByTime(600)
    sendState({ mode: 'map' }, environment)

    const ready = buildRichBattleState()
    const command = environment.runtime._vcmiMobileCommand

    sendState({ ...ready, canWait: false }, environment)
    command.mockClear()
    await navigation.openMore(navigationArea())

    const waited = screen.getByRole<HTMLButtonElement>('menuitem', {
      name: unavailable,
    })

    expect(waited.disabled).toBe(true)

    await navigation.user.click(waited)
    await navigation.user.keyboard('{Escape}')

    expect(command).not.toHaveBeenCalled()

    const round = ready.round + 1

    sendState({ ...ready, round }, environment)
    command.mockClear()
    await navigation.choose(navigationArea(), available)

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

it('opens English battle inspection and routes an inspected stack to the engine', async () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)

  const battle = buildRichBattleState()

  sendState(battle, environment)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()
  await navigation.choose(navigationArea(), /^Inspect/u)

  const sheet = screen.getByRole('dialog', { name: 'Inspect creatures' })
  const sheetControls = playerControls(sheet)

  await sheetControls.press(/Gobelin/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(114, 2, 0, 0, 0, 0)

  await sheetControls.press('Close')

  expect(screen.queryByRole('dialog')).toBeNull()
})

it('routes the English fort return control to the native castle', async () => {
  localeSession.language = 'en'

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()
  sendState({ mode: 'dialog', dialogKind: 'fort' }, environment)
  await navigation.press(/Back to castle$/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)
})

const recruitHeroes = /(?:Recruter|Taverne|Héros)/u

it('waits for the tavern to be built before issuing its native command', async () => {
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

  await navigation.choose(navigationArea(), recruitHeroes)

  expect(toast('Construis une taverne pour recruter des héros.')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  sendState(
    {
      ...town,
      buildings: [{ ...town.buildings[0], built: true }],
    },
    environment,
  )
  await navigation.choose(navigationArea(), recruitHeroes)

  expect(command).toHaveBeenCalledExactlyOnceWith(39, 8, 0, 0, 0, 0)
})

it('opens the first available hero’s army when the map has no selected hero', async () => {
  localeSession.language = 'en'

  const command = environment.runtime._vcmiMobileCommand
  const hero = { index: 5, name: 'Orrin', movement: 150 }

  sendState({ mode: 'map', turn: true, heroes: [hero] }, environment)
  command.mockClear()

  const troops = navigation.button(/Troops|Army|Heroes/u)

  expect(troops.disabled).toBe(false)

  await navigation.user.click(troops)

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

  const sheet = within(screen.getByRole('region', { name: 'Hero equipment' }))

  expect(
    sheet.getByRole('button', { name: /^Army · 1/u, pressed: true }),
  ).toBeTruthy()
  expect(sheet.getByRole('button', { name: /Pikeman/u })).toBeTruthy()
})

it('toggles the English landscape battle camera without issuing a battle order', async () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  setElementSize(application, 844, 390)
  setElementSize(scene, 740, 330, 48, 0)
  sendState(buildRichBattleState(), environment)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()

  const camera = screen.getByRole('button', { name: cameraName })

  expect(camera.textContent).toBe('Zoom in')
  expect(application.dataset.battleCamera).toBe('whole')

  await navigation.user.click(camera)

  expect(camera.textContent).toBe('Full view')
  expect(application.dataset.battleCamera).toBe('close')
  expect(camera.getAttribute('aria-pressed')).toBe('false')

  await navigation.user.click(camera)

  expect(camera.textContent).toBe('Zoom in')
  expect(application.dataset.battleCamera).toBe('whole')
  expect(camera.getAttribute('aria-pressed')).toBe('true')
  expect(command).not.toHaveBeenCalled()
})

it('returns from the classic marketplace to the English mobile controls', async () => {
  localeSession.language = 'en'
  sendState(marketFrame(), environment)

  const command = environment.runtime._vcmiMobileCommand
  const marketplace = marketPage()

  expect(marketplace).not.toBeNull()

  command.mockClear()

  await playerControls(application).press(/Classic/u)

  expect(application.dataset.marketView).toBe('classic')
  expect(marketPage()).toBeNull()

  await navigation.press('Mobile view')

  expect(application.dataset.marketView).toBe('mobile')
  expect(marketPage()).toBe(marketplace)
  expect(command).not.toHaveBeenCalled()
})

it('toggles the English portrait camera through the native bridge', async () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  setElementSize(application, 390, 844)
  setElementSize(scene, 390, 620, 48, 0)
  sendState(buildRichBattleState(), environment)

  const command = environment.runtime._vcmiMobileCommand
  const button = screen.getByRole('button', { name: cameraName })

  expect(button.textContent).toBe('Vertical view')

  command.mockClear()

  await navigation.user.click(button)

  expect(button.textContent).toBe('Classic view')
  expect(button.getAttribute('aria-pressed')).toBe('true')
  expect(application.dataset.verticalBattle).toBe('true')

  const context: SceneDrawing = required(
    scene.getContext('2d'),
    'scene context',
  )

  if (context.drawImage.mockClear === undefined) {
    throw new Error('Missing drawImage mock')
  }

  context.drawImage.mockClear()
  environment.runFrame(1200)

  expect(context.fillRect).toHaveBeenLastCalledWith(0, 0, 390, 620)
  expect(context.drawImage).not.toHaveBeenCalled()

  await navigation.user.click(button)

  expect(button.textContent).toBe('Vertical view')
  expect(button.getAttribute('aria-pressed')).toBe('false')
  expect(application.dataset.verticalBattle).toBe('false')
  expect(command.mock.calls).toEqual([
    [95, 1, 0, 0, 0, 0],
    [95, 0, 0, 0, 0, 0],
  ])
})

it('confirms the native commander dialog through its English fallback control', async () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  sendState({ mode: 'dialog', dialogKind: 'commander-level-up' }, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(1100)
  environment.runFrame(1120)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()
  await navigation.press(/Confirm skill$/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(1, 0, 0, 0, 0, 0)
})

it('waits for the marketplace to be present in the town receipt', async () => {
  localeSession.language = 'en'

  const town = { mode: 'town', turn: true, townName: 'Steadwick' }

  sendState(town, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(1500)
  environment.runFrame(1520)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()
  await navigation.choose(navigationArea(), /Market/u)

  expect(toast('Build this structure first.')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  const marketplace = { id: 8, key: 'core:marketplace', built: true }

  sendState({ ...town, buildings: [marketplace] }, environment)
  await navigation.choose(navigationArea(), /Market/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(39, 8, 0, 0, 0, 0)
})
