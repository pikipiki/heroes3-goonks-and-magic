import { required } from '../../src/browser/required-value.mts'
import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { sendState } from './mobile-fixtures.mts'
import { failImage, requestArmySheet } from './browser-signal-fixtures.mts'
import {
  closeGame,
  finishTransition,
  openGame,
  pressStaleButton,
} from './mobile-game-fixtures.mts'
import { creature, hallFrame } from './recruitment-fixtures.mts'

import type { GameFixture } from './mobile-game-fixtures.mts'
import type { BrowserFixtureWindow } from './mobile-fixtures.types.mts'

declare const window: BrowserFixtureWindow

let env: GameFixture['env']
let root: GameFixture['root']
let navigation: GameFixture['navigation']
let player: GameFixture['player']

const act = (name: string): Promise<void> => player.choose(navigation, name)

const confirmation = () => screen.getByRole('dialog')

const toast = () =>
  screen
    .getAllByRole('status')
    .map((status) => status.textContent)
    .join(' ')

async function clickDialogButton(label: string): Promise<void> {
  await player.user.click(
    within(confirmation()).getByRole('button', { name: label }),
  )
  await vi.advanceTimersByTimeAsync(500)
}

async function writeRecruits(amount: string): Promise<void> {
  const field = within(root).getByRole('spinbutton', {
    name: 'Quantité à recruter',
  })

  await player.user.clear(field)
  await player.user.type(field, amount)
}

beforeAll(async () => {
  ;({ env, root, navigation, player } = await openGame({
    prepare: () =>
      required(window.goonkAssetURLs, 'assets').push({
        path: '/sprites/archer.png',
        url: '/assets/sprites/archer.png',
      }),
  }))
})

afterAll(() => closeGame(env))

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
  await vi.advanceTimersByTimeAsync(0)
  await player.press(/Parcourir les cartes/u)
  await player.user.click(
    within(confirmation()).getByRole('button', { name: /Map "B"/u }),
  )

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(24, 1, 0, 0, 0, 0)

  sendState({
    mode: 'load',
    lobbyReady: true,
    selectedIndex: 0,
    selectedMap: 'goonk-auto',
    maps: [{ index: 0, name: 'goonk-auto', file: 'saves/goonk-auto.vsgm1' }],
  })

  const deleteBtn = player.button('Supprimer la sauvegarde automatique')

  await player.user.click(deleteBtn)

  expect(screen.getAllByRole('dialog')).toHaveLength(1)

  await clickDialogButton('Annuler')

  expect(deleteBtn.disabled).toBe(false)

  await player.user.click(deleteBtn)
  await clickDialogButton('Supprimer')
  await clickDialogButton('Fermer')

  expect(deleteBtn.disabled).toBe(false)

  window.goonkOnlineConfigured = false
  window.goonkHostedAlerts = false
  sendState({ mode: 'menu' })
  await screen.findByRole('button', { name: 'Nouvelle aventure' })

  expect(screen.queryByRole('button', { name: 'Multijoueur' })).toBeNull()

  await player.press('Nouvelle aventure')
  vi.advanceTimersByTime(26000)

  expect(
    await screen.findByRole('button', { name: 'Redémarrer et réessayer' }),
  ).toBeTruthy()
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
    towns: [{ id: 11, index: 0, name: 'Steadwick' }],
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

it('handles map worldView, hero shortcuts, weekly recruits, and army sheet callbacks', async () => {
  const mapState = buildMapState()

  sendState(mapState, env)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(4, 0, 0, 0, 0, 0)

  await player.press('Quitter la vue aérienne et revenir au héros')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(87, 0, 0, 0, 0, 0)

  sendState({ ...mapState, worldView: false, heroName: 'Catherine' }, env)
  await player.press(/^Orrin/u)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(4, 1, 0, 0, 0, 0)

  await act('Villes')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(5, 0, 0, 0, 0, 0)

  await act('Échanger')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(91, 9, 0, 0, 0, 0)

  await player.press('Recentrer sur le château')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(56, 0, 0, 0, 0, 0)

  requestArmySheet(root)

  expect(root.dataset.sheet).toBe('army')

  await player.press('Recentrer sur le héros')

  expect(root.dataset.sheet).toBeUndefined()

  await act('Troupes')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(55, 0, 0, 0, 0, 0)

  pressStaleButton(root, 'save')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(7, 0, 0, 0, 0, 0)

  pressStaleButton(root, 'weekly-recruits')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(88, 1, 0, 0, 0, 0)

  await player.press('Fermer')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(88, 0, 0, 0, 0, 0)

  requestArmySheet(root)

  const brokenImg = document.createElement('img')

  brokenImg.dataset.nativePortrait = '2'
  brokenImg.alt = 'Archer'
  root.append(brokenImg)
  failImage(brokenImg)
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

  await player.press('Fermer')
  vi.advanceTimersByTime(3000)
})

it('buys through the recruitment hall and validates standalone dwelling recruitment', async () => {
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
  finishTransition(env)
  await act('Recruter des héros')

  expect(toast()).toContain('interdite')

  const command = env.runtime._vcmiMobileCommand

  command.mockClear()
  await act('Recrutement')

  expect(command).toHaveBeenCalledExactlyOnceWith(54, 0, 0, 0, 0, 0)

  const hallTroop = creature({ level: 1, cost: [] })

  sendState(
    {
      ...townState,
      mode: 'fort',
      resources: [],
      fortFamilies: [{ level: 1, count: 5, variants: [hallTroop] }],
    },
    env,
  )
  command.mockClear()
  await player.pressKey(player.button(/^(?:Recruter|Acheter|Recruit|Buy)/u))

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

  expect(screen.getByText(/Garde loyal\./u)).toBeTruthy()

  await writeRecruits('99')
  await act('Recruter')

  expect(toast()).toContain('entre 1')

  await writeRecruits('2')
  env.runtime._vcmiMobileCommand.mockClear()
  await act('Recruter')

  expect(env.runtime._vcmiMobileCommand.mock.calls).toEqual([
    [31, 2, 0, 0, 0, 0],
    [32, 0, 0, 0, 0, 0],
  ])

  sendState(
    {
      ...townState,
      openTownHall: false,
      armies: [{ id: 10, slots: [{ id: 1, name: 'Pikeman', count: 6 }] }],
    },
    env,
  )
  finishTransition(env)

  expect(toast()).toContain('Recrutement confirmé')
})

it('handles online resume, classic exchange, dialog modes, and shortcut buttons', async () => {
  sendState({
    mode: 'online-lobby',
    onlineMatch: true,
    onlineHost: true,
    onlineLoading: true,
    onlineSaveAvailable: true,
    onlineCanResume: true,
    selectedMap: 'Duel',
  })
  await act('Dernière partie en ligne')

  expect(env.runtime._vcmiMobileCommand).toHaveBeenLastCalledWith(
    80,
    0,
    0,
    0,
    0,
    0,
  )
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
  await player.press(/^(?:Fermer|Close)/u)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(93, 0, 0, 0, 0, 0)

  for (const kind of ['fort', 'commander', 'blacksmith', 'thieves-guild']) {
    sendState({ mode: 'dialog', dialogKind: kind }, env)
  }

  sendState({ mode: 'hero' }, env)
  sendState(hallFrame({ fortFamilies: [] }), env)
  sendState({ mode: 'custom-unknown' }, env)

  const actions =
    'presentation-back market-mobile online-mobile online-scenario hero-mobile hero-back commander-mobile'

  for (const uiName of actions.split(' ')) pressStaleButton(root, uiName)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(43, 0, 0, 0, 0, 0)
})
