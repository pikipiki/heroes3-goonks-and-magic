import { required } from '../../src/browser/required-value.mts'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { screen, within } from 'storybook/test'
import { localeSession } from '../../web/locale-state.mjs'
import {
  mapTwoClicks,
  setMapTwoClicks,
} from '../../web/map-click-preferences.mjs'
import { sampleMapState, sendState } from './mobile-fixtures.mts'
import { requestArmySheet, signalWindow } from './browser-signal-fixtures.mts'
import {
  controlPointerCapture,
  touchGestures,
} from './mobile-user-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

import type { GameFixture } from './mobile-game-fixtures.mts'

let env: GameFixture['env']
let root: GameFixture['root']
let navigation: GameFixture['navigation']
let scene: GameFixture['scene']
let player: GameFixture['player']

const act: (name: string) => Promise<void> = (name) =>
  player.choose(navigation, name)

beforeAll(async () => {
  ;({ env, root, navigation, scene, player } = await openGame())
})

afterAll(() => closeGame(env))

it.each([
  {
    language: 'fr',
    waiting: 'Tour adverse en cours…',
    route:
      'Trajet choisi · 2 jour(s). Touche à nouveau la même destination pour partir.',
    routeWithoutDuration:
      'Trajet choisi. Touche à nouveau la même destination pour partir.',
    exchange: 'Utilise Échanger pour transférer des objets ou des troupes.',
    preview:
      'Touche une case pour voir le trajet, puis la même case pour partir.',
  },
  {
    language: 'en',
    waiting: 'Enemy turn in progress…',
    route: 'Path selected · 2 day(s). Tap the same destination again to move.',
    routeWithoutDuration:
      'Path selected. Tap the same destination again to move.',
    exchange: 'Use Exchange to transfer items or troops.',
    preview: 'Tap a hex to preview the path, then tap it again to move.',
  },
] satisfies (Record<string, string> & { language: 'en' | 'fr' })[])(
  'announces the native turn, remaining time and route in $language',
  ({ language, waiting, route, routeWithoutDuration, preview, exchange }) => {
    const previousLanguage = localeSession.language
    const previousPreference = mapTwoClicks()

    try {
      localeSession.language = language
      setMapTwoClicks(true)

      const state = { ...sampleMapState, exchangePartners: [], hasPath: false }

      sendState({ ...state, turn: false, turnRemainingMs: 65_200 }, env)

      expect(screen.getByText('1:06 · ' + waiting)).toBeTruthy()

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

      expect(screen.getByText('0:01 · ' + route)).toBeTruthy()

      sendState({ ...state, turn: true, hasPath: true, pathTurns: 0 }, env)

      expect(screen.getByText('2:05 · ' + routeWithoutDuration)).toBeTruthy()

      sendState(
        {
          ...state,
          turn: true,
          exchangePartners: sampleMapState.exchangePartners,
        },
        env,
      )

      expect(screen.getByText('2:05 · ' + exchange)).toBeTruthy()

      sendState({ ...state, turn: true, turnRemainingMs: undefined }, env)

      expect(screen.getByText(preview)).toBeTruthy()
    } finally {
      localeSession.language = previousLanguage
      setMapTwoClicks(previousPreference)
    }
  },
)

const menuButtons = () =>
  within(required(scene.parentElement, 'menu'))
    .queryAllByRole('button')
    .map((button) => button.textContent)

it('mounts mobile shell and navigates home, multiplayer, campaign and lobby menus', async () => {
  const command = env.runtime._vcmiMobileCommand

  expect(root).toBeTruthy()

  vi.advanceTimersByTime(300)

  expect(env.runtime._vcmiMobileEnable).toHaveBeenCalledWith(1)

  sendState({ mode: 'menu' }, env)

  const hostedEvent = vi.fn()

  window.addEventListener('goonk-open-hosted-match', hostedEvent)
  await player.pressKey(player.button('Multijoueur'))

  expect(screen.getByRole('heading', { name: 'Multijoueur' })).toBeTruthy()

  await player.press('Serveur dédié')

  expect(hostedEvent).toHaveBeenCalledOnce()

  await player.pressKey(player.button('Retour'))

  expect(screen.queryByRole('heading', { name: 'Multijoueur' })).toBeNull()
  expect(document.activeElement).toBe(player.button('Multijoueur'))

  sendState({ mode: 'connecting' })
  await screen.findByRole('heading', {
    name: 'Ouverture des options de partie',
  })

  expect(menuButtons()).toEqual([])

  sendState({ mode: 'campaign' })

  const campaignList = within(screen.getByLabelText('Campagnes disponibles'))
  const noCampaign = 'Aucune campagne compatible n’est installée.'

  expect(campaignList.queryByRole('button')).toBeNull()
  expect(campaignList.getByText(noCampaign)).toBeTruthy()

  command.mockClear()

  const campaigns = {
    mode: 'campaign',
    campaigns: [{ index: 0, name: 'Long Live the Queen' }],
  }

  sendState(campaigns)

  const campaign = await campaignList.findByRole('button', {
    name: 'Long Live the Queen',
  })

  expect(campaignList.queryByText(noCampaign)).toBeNull()

  sendState(campaigns)

  expect(campaignList.getByRole('button')).toBe(campaign)
  expect(command).not.toHaveBeenCalled()

  await player.user.click(campaign)

  expect(command).toHaveBeenCalledExactlyOnceWith(52, 0, 0, 0, 0, 0)

  const lobby = {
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
  }

  sendState(lobby)
  await vi.advanceTimersByTimeAsync(0)

  expect(command).toHaveBeenCalledWith(24, 1, 0, 0, 0, 0)

  await player.user.click(screen.getByRole('radio', { name: 'Difficile' }))

  expect(command).toHaveBeenCalledWith(25, 2, 0, 0, 0, 0)

  sendState({ ...lobby, selectedMap: 'XL Map', difficulty: 2 }, env)
  await vi.advanceTimersByTimeAsync(0)
  await player.press(/Choisir le château/u)
  await vi.advanceTimersByTimeAsync(100)
  await player.user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: /Aléatoire/u,
    }),
  )

  expect(command).toHaveBeenCalledWith(37, -1, 0, 0, 0, 0)

  sendState({
    mode: 'load',
    lobbyReady: true,
    selectedIndex: 0,
    selectedMap: 'goonk-auto',
    maps: [{ index: 0, name: 'goonk-auto', file: 'saves/goonk-auto.vsgm1' }],
  })

  expect(player.button('Supprimer la sauvegarde automatique')).toBeTruthy()
})

it('reuses launch status until the requested screen is ready and then unmounts it', async () => {
  const status = () =>
    screen
      .queryByRole('progressbar', { name: 'Ouverture des options de partie' })
      ?.closest('[role=status]') ?? null

  const command = env.runtime._vcmiMobileCommand

  sendState({ mode: 'menu' }, env)
  command.mockClear()

  expect(status()).toBeNull()

  await player.press('Charger une partie')

  const waiting = status()

  expect(waiting).not.toBeNull()
  expect(command).toHaveBeenCalledExactlyOnceWith(23, 0, 0, 0, 0, 0)

  sendState({ mode: 'connecting', launchAction: 23 }, env)

  expect(status()).toBe(waiting)

  sendState({ mode: 'load', lobbyReady: true }, env)

  expect(status()).toBeNull()

  sendState({ mode: 'menu' }, env)
  await player.press('Nouvelle aventure')

  expect(status()).not.toBeNull()
  expect(status()).not.toBe(waiting)

  sendState({ mode: 'dialog', dialogKind: 'message' }, env)

  expect(status()).toBeNull()
})

it('handles map actions, sheets, pointers, overview and wake lifecycle', async () => {
  const command = env.runtime._vcmiMobileCommand

  sendState(sampleMapState, env)

  await act('Marcher')

  expect(command).toHaveBeenCalledWith(2, 0, 0, 0, 0, 0)

  await act('Villes')

  expect(root.dataset.sheet).toBe('towns')

  await player.pressKey(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Steadwick',
    }),
  )

  expect(command).toHaveBeenCalledWith(5, 0, 0, 0, 0, 0)

  await act('Échanger')

  expect(root.dataset.sheet).toBe('exchange-partner')

  await player.pressKey(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Orrin' }),
  )

  expect(command).toHaveBeenCalledWith(91, 2, 0, 0, 0, 0)

  await player.press('Recentrer sur le château')

  expect(root.dataset.sheet).toBe('town-focus')

  await player.press('Fermer')

  await player.press('Recentrer sur le héros')
  await act('Fin tour')

  expect(command).toHaveBeenCalledWith(3, 0, 0, 0, 0, 0)

  requestArmySheet(root)

  expect(root.dataset.sheet).toBe('army')

  await player.press('Fermer')

  vi.advanceTimersByTime(2100)
  env.runFrame(2200)
  controlPointerCapture(scene, false)

  const touch = touchGestures(player.user, scene)

  await touch.press(120, 180)
  await touch.move(122, 182)
  await touch.release(122, 182)

  const overviewPointer = env.runtime._vcmiMobilePointer

  expect(overviewPointer).toHaveBeenCalled()

  const overview = screen.getByLabelText(/^Vue d’ensemble/u)

  overviewPointer.mockClear()
  await player.user.pointer({
    keys: '[TouchA]',
    target: overview,
    coords: { clientX: 50, clientY: 50 },
  })

  expect(overviewPointer).toHaveBeenCalledExactlyOnceWith(640, 27, 5)

  overview.focus()
  await player.user.keyboard('{ArrowRight}')

  expect(overviewPointer).toHaveBeenCalledTimes(2)
  expect(overviewPointer).toHaveBeenLastCalledWith(
    expect.any(Number),
    expect.any(Number),
    5,
  )

  signalWindow('resize')
  signalWindow('focus')
  vi.advanceTimersByTime(600)
})

it('ends only the active turn and restores the map from the world view', async () => {
  const command = env.runtime._vcmiMobileCommand

  sendState({ ...sampleMapState, turn: false }, env)
  command.mockClear()

  const endTurn = () =>
    within(navigation).getByRole<HTMLButtonElement>('button', {
      name: 'Fin tour',
    })

  expect(endTurn().disabled).toBe(true)

  await player.user.click(endTurn())

  expect(command).not.toHaveBeenCalled()

  sendState({ ...sampleMapState, worldView: true }, env)

  expect(endTurn().disabled).toBe(false)

  await player.press('Quitter la vue aérienne et revenir au héros')
  await player.user.click(endTurn())

  expect(command.mock.calls).toEqual([
    [87, 0, 0, 0, 0, 0],
    [3, 0, 0, 0, 0, 0],
  ])
})

it('centers directly on a single castle and waits for a choice when there are two', async () => {
  const command = env.runtime._vcmiMobileCommand

  const centerTown = () => player.press('Recentrer sur le château')

  sendState({ ...sampleMapState, towns: [sampleMapState.towns[1]] }, env)
  command.mockClear()
  await centerTown()

  expect(command).toHaveBeenCalledExactlyOnceWith(56, 1, 0, 0, 0, 0)
  expect(root.dataset.sheet).not.toBe('town-focus')

  sendState(sampleMapState, env)
  command.mockClear()
  await centerTown()

  expect(root.dataset.sheet).toBe('town-focus')
  expect(command).not.toHaveBeenCalled()

  const towns = within(screen.getByRole('dialog'))
    .getAllByRole('button')
    .filter((town) => town.getAttribute('aria-label') !== 'Fermer')

  expect(towns.map((town) => town.textContent)).toEqual([
    'Steadwick',
    'Brettonia',
  ])

  await player.pressKey(required(towns[1], 'second town'))

  expect(command).toHaveBeenCalledExactlyOnceWith(56, 1, 0, 0, 0, 0)
  expect(root.dataset.sheet).not.toBe('town-focus')
})
