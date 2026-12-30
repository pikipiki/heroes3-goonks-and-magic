import { mountPreparedFixture } from './native-material-fixtures.mts'
import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/material-components.mjs'
import { requestArmySheet } from './browser-signal-fixtures.mts'
import {
  installMobileEnv,
  sendState,
  setElementSize,
  setOverviewSize,
} from './mobile-fixtures.mjs'
import { pressStaleButton } from './mobile-game-fixtures.mjs'
import {
  gameNavigation,
  gameScene,
  gameShell,
  playerControls,
  topBar,
} from './mobile-user-fixtures.mts'
import { controlNetworkLimits } from './network-limit-fixture.mts'

let env
let root
let player
let navigation

const sheet = () => screen.queryByRole('dialog')

function flushTownTransition() {
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  env.runFrame(520)
}

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  root = gameShell()
  player = playerControls(root)
  navigation = gameNavigation(root)
  setElementSize(root, 390, 844)
  setElementSize(topBar(root), 390, 48)
  setElementSize(navigation, 390, 56, 788, 0)
  setElementSize(gameScene(root), 390, 620, 48, 0)
  setOverviewSize(240, 240, 48, 0)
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

it('returns from a building detail to the list before closing the construction sheet', async () => {
  sendState({ mode: 'map', turn: true }, env)
  sendState(
    {
      mode: 'town',
      turn: true,
      townName: 'Steadwick',
      townFaction: 'core:castle',
      armyTownId: 25,
      buildings: [
        {
          id: 5,
          key: 'core:tavern',
          name: 'Taverne',
          state: 3,
          allowed: true,
          built: false,
        },
      ],
    },
    env,
  )
  flushTownTransition()

  const limits = controlNetworkLimits()

  await player.press('Construire')
  limits[0].expire()
  await vi.advanceTimersByTimeAsync(1700)

  expect(root.dataset.sheet).toBe('build')

  const list = within(sheet())

  await player.user.click(list.getByRole('button', { name: /^Taverne/u }))

  expect(list.queryByRole('button', { name: /^Taverne/u })).toBeNull()
  expect(list.getByText('Taverne')).toBeTruthy()

  await player.pressKey(list.getByRole('button', { name: 'Retour' }))

  expect(root.dataset.sheet).toBe('build')
  expect(list.getByRole('button', { name: /^Taverne/u })).toBeTruthy()
  expect(list.queryByRole('button', { name: 'Retour' })).toBeNull()

  await player.user.click(list.getByRole('button', { name: 'Fermer' }))

  expect(root.dataset.sheet).toBeUndefined()
})

it('closes the exchange sheet with its cross alone after the construction sheet', async () => {
  sendState(
    {
      mode: 'map',
      turn: true,
      heroName: 'Catherine',
      heroes: [{ index: 0, name: 'Catherine' }],
      exchangePartners: [
        { id: 9, name: 'Orrin' },
        { id: 10, name: 'Gem' },
      ],
    },
    env,
  )
  await player.choose(gameNavigation(root), 'Échanger')

  expect(root.dataset.sheet).toBe('exchange-partner')

  const exchange = within(sheet())

  expect(exchange.queryByRole('button', { name: 'Retour' })).toBeNull()

  await player.user.click(exchange.getByRole('button', { name: 'Fermer' }))

  expect(root.dataset.sheet).toBeUndefined()
})

it('rejects a queued adventure action when the hero and castle disappear', () => {
  const snapshot = {
    mode: 'map',
    turn: true,
    heroName: 'Catherine',
    heroes: [{ index: 0, name: 'Catherine' }],
    towns: [{ id: 11, index: 0, name: 'Steadwick' }],
    exchangePartners: [{ id: 9, name: 'Orrin' }],
  }

  sendState(snapshot, env)
  sendState(
    {
      ...snapshot,
      heroName: '',
      heroes: [],
      towns: [],
      exchangePartners: [],
    },
    env,
  )

  const command = env.runtime._vcmiMobileCommand

  command.mockClear()

  pressStaleButton(root, 'hero-exchange')
  pressStaleButton(root, 'center-town')
  pressStaleButton(root, 'heroes')

  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.sheet).toBeUndefined()
  expect(within(root).getByText('Select a hero on the map first.')).toBeTruthy()
})

it('checks current availability before handling queued town and recruitment actions', async () => {
  const town = {
    mode: 'town',
    turn: true,
    townName: 'Steadwick',
    townFaction: 'core:castle',
    buildings: [{ id: 4, key: 'core:blacksmith', built: true }],
  }
  const offer = {
    mode: 'recruit',
    turn: true,
    recruitAmount: 3,
    recruitMaximum: 10,
    recruitUnit: { id: 1, name: 'Piquier' },
  }

  const deliverControl = (previous) => {
    const button = previous.cloneNode(false)

    button.disabled = false
    root.append(button)
    button.click()
    button.remove()
  }

  const command = env.runtime._vcmiMobileCommand

  sendState(town, env)
  vi.advanceTimersByTime(450)
  env.runFrame(500)
  await player.openMore(navigation)

  const forge = within(navigation).getByRole('menuitem', {
    name: 'Machine de guerre',
  })

  expect(forge.disabled).toBe(false)

  sendState({ ...town, buildings: [] }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(550)
  command.mockClear()
  deliverControl(forge)

  expect(command).not.toHaveBeenCalled()

  sendState(offer, env)

  const recruit = player.button('Recruter')
  const maximum = player.button('Tout')

  expect(recruit.disabled).toBe(false)
  expect(maximum.disabled).toBe(false)

  sendState({ ...offer, turn: false, recruitMaximum: undefined }, env)
  deliverControl(recruit)

  expect(command).not.toHaveBeenCalled()

  deliverControl(maximum)

  expect(command).toHaveBeenCalledExactlyOnceWith(31, 0, 0, 0, 0, 0)
})

it('does not focus the original adventure command after its owner removes it', async () => {
  const snapshot = {
    mode: 'map',
    turn: true,
    heroName: 'Catherine',
    hasPath: true,
  }

  sendState(snapshot, env)

  const move = player.button('Marcher')

  move.focus()

  expect(document.activeElement).toBe(move)

  requestArmySheet(root)

  expect(root.dataset.sheet).toBe('army')

  mountPreparedFixture(move.parentElement, '')

  expect(move.isConnected).toBe(false)

  const restore = vi.spyOn(move, 'focus')

  await player.user.click(
    within(sheet()).getByRole('button', { name: 'Fermer' }),
  )

  expect(root.dataset.sheet).toBeUndefined()
  expect(restore).not.toHaveBeenCalled()

  restore.mockRestore()
  sendState({ ...snapshot, hasPath: false }, env)
})

it('offers commander recruitment in both languages when the visiting hero is eligible', async () => {
  const town = {
    mode: 'town',
    turn: true,
    townName: 'Steadwick',
    townFaction: 'core:castle',
    buildings: [{ id: 5, key: 'core:tavern', built: true }],
  }

  const action = () =>
    within(navigation).queryByRole('menuitem', {
      name: /^(?:Hire a commander|Engager un commandant)$/u,
    })

  const command = env.runtime._vcmiMobileCommand
  const previous = localeSession.language

  try {
    for (const [language, label] of [
      ['en', 'Hire a commander'],
      ['fr', 'Engager un commandant'],
    ]) {
      localeSession.language = language
      sendState(town, env)
      flushTownTransition()
      await player.openMore(navigation)

      expect(action()).toBeNull()

      sendState({ ...town, townCommanderRecruitment: true }, env)
      flushTownTransition()

      if (!action()) await player.openMore(navigation)

      expect(action().textContent).toBe(label)

      command.mockClear()
      await player.user.click(action())

      expect(command).toHaveBeenCalledExactlyOnceWith(123, 0, 0, 0, 0, 0)
    }
  } finally {
    localeSession.language = previous
  }
})
