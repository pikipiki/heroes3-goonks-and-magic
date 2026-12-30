import { required } from '../../src/browser/required-value.mts'
import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

import type { GameFixture } from './mobile-game-fixtures.mts'

let environment: GameFixture['env']
let application: GameFixture['root']
let player: GameFixture['player']

async function receive(state: object): Promise<void> {
  sendState(state, environment)
  await vi.advanceTimersByTimeAsync(0)
}

const start = () => player.button(/^(?:Start adventure|Load game)$/u)

const mapCard = () =>
  player.button(/(?:Browse maps|Choose save) ›$|Please wait…$/u)

const setting: (control: HTMLElement) => Element = (control) =>
  required(control.closest('[aria-busy]'), 'setting')

async function pickFrom(card: HTMLElement, name: RegExp): Promise<void> {
  await player.user.click(card)
  await vi.advanceTimersByTimeAsync(100)
  await player.user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name }),
  )
}

beforeAll(async () => {
  const game = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = game.env
  application = game.root
  player = game.player
})

afterAll(() => closeGame(environment))

it('waits for the scenario catalogue before defaulting to a smaller map', async () => {
  const command = environment.runtime._vcmiMobileCommand
  const scenario = { index: 4, name: 'Dragon Pass', width: 72 }
  const lobby = {
    mode: 'lobby',
    lobbyReady: true,
    maps: [scenario],
    selectedMap: '',
    difficulty: 1,
  }

  await receive({ mode: 'menu' })
  command.mockClear()

  await receive({ ...lobby, mapsLoading: true })

  expect(start().disabled).toBe(true)

  const footer = within(application).getByRole('contentinfo')

  expect(within(footer).getByText('Loading scenarios…')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  await receive({ ...lobby, mapsLoading: false })

  expect(command).toHaveBeenCalledExactlyOnceWith(24, 4, 0, 0, 0, 0)
  expect(start().disabled).toBe(true)

  await receive({ ...lobby, selectedMap: scenario.name })

  expect(start().disabled).toBe(false)
  expect(within(mapCard()).getByText('Dragon Pass')).toBeTruthy()
  expect(command).toHaveBeenCalledTimes(1)
})

it('waits for the native difficulty and faction receipts independently', async () => {
  const map = { index: 0, name: 'Dragon Pass', width: 144, castleChoice: true }
  const lobby = {
    mode: 'lobby',
    lobbyReady: true,
    selectedMap: map.name,
    maps: [map],
    selectedFaction: 0,
    difficulty: 1,
    factions: [
      { id: 0, name: 'Castle' },
      { id: 1, name: 'Rampart' },
    ],
  }

  await receive(lobby)

  const hard = () =>
    screen.getByRole<HTMLInputElement>('radio', { name: 'Hard' })

  const castle = () => player.button(/^Starting faction/u)

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()

  await player.user.click(hard())
  await pickFrom(castle(), /^Rampart/u)

  expect(command.mock.calls).toEqual([
    [25, 2, 0, 0, 0, 0],
    [37, 1, 0, 0, 0, 0],
  ])

  await receive(lobby)

  expect(setting(hard()).getAttribute('aria-busy')).toBe('true')
  expect(setting(castle()).getAttribute('aria-busy')).toBe('true')
  expect(hard().checked).toBe(true)
  expect(castle().textContent).toContain('Rampart')
  expect(mapCard().disabled).toBe(true)
  expect(start().disabled).toBe(true)

  await receive({ ...lobby, selectedFaction: 1 })

  expect(setting(castle()).getAttribute('aria-busy')).toBe('false')
  expect(castle().disabled).toBe(false)
  expect(hard().disabled).toBe(true)
  expect(start().disabled).toBe(true)

  await receive({ ...lobby, selectedFaction: 1, difficulty: 2 })

  expect(setting(hard()).getAttribute('aria-busy')).toBe('false')
  expect(hard().disabled).toBe(false)
  expect(mapCard().disabled).toBe(false)
  expect(start().disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(2)
})

it('keeps the random map form on screen during native hotseat setup', async () => {
  const map = { index: 4, name: 'Dragon Pass', width: 144, castleChoice: true }
  const lobby = {
    mode: 'lobby',
    lobbyReady: true,
    selectedMap: map.name,
    maps: [map],
    selectedFaction: 0,
    difficulty: 1,
    lobbyHumanCount: 1,
    factions: [{ id: 0, name: 'Castle' }],
  }

  sessionStorage.removeItem('heroes-goonk.lobby-draft')
  await receive({ mode: 'menu' })
  await receive(lobby)

  const command = environment.runtime._vcmiMobileCommand

  await player.press('Random map generator')

  const generate = player.button('Generate and start')

  await player.press(/^Increase Human players/u)

  const humans = required(
    player.button(/^Increase Human players/u).parentElement,
    'human player controls',
  )

  expect(within(humans).getByRole('status').textContent).toMatch(/^2/u)

  command.mockClear()
  await player.user.click(generate)

  expect(command).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)
  expect(generate.disabled).toBe(true)

  await receive({ mode: 'menu' })

  expect(application.dataset.mode).toBe('lobby')
  expect(player.button('Generate and start')).toBe(generate)
  expect(command).toHaveBeenLastCalledWith(20, 2, 0, 0, 0, 0)

  await receive({ ...lobby, lobbyHumanCount: 2, selectedMap: '' })

  expect(command).toHaveBeenLastCalledWith(24, map.index, 0, 0, 0, 0)
  expect(within(humans).getByRole('status').textContent).toMatch(/^2/u)

  await receive({ ...lobby, lobbyHumanCount: 2 })

  expect(command).toHaveBeenLastCalledWith(48, 2, 2, 144, 0, 0)

  await receive({
    ...lobby,
    customMap: true,
    customMapOptions: { players: 2, humans: 2, size: 144, levels: 1 },
  })

  expect(command).toHaveBeenLastCalledWith(22, 0, 0, 0, 0, 0)

  await receive({ mode: 'map', turn: true })

  expect(application.dataset.mode).toBe('map')
  expect(command).toHaveBeenCalledTimes(5)

  sessionStorage.removeItem('heroes-goonk.lobby-draft')
})

it('keeps the save picker usable after an automatic save cannot be deleted', async () => {
  const { runtime } = environment

  runtime.goonkTemporaryStorage = true
  runtime.FS = {
    readdir: () => ['goonk-auto.vsgm1', 'campaign.vsgm1'],
    unlink: vi.fn(() => {
      throw new Error('Storage write failed')
    }),
  }
  await receive({
    mode: 'load',
    lobbyReady: true,
    selectedIndex: 0,
    maps: [{ index: 0, name: 'goonk-auto', file: 'saves/goonk-auto.vsgm1' }],
  })

  const removeSave = player.button('Delete autosave')

  const dialog = () => screen.queryByRole('dialog')

  const answer: (name: string) => Promise<void> = (name) =>
    player.user.click(
      within(required(dialog(), 'dialog')).getByRole('button', { name }),
    )

  try {
    await player.user.click(removeSave)
    await answer('Delete')
    await vi.advanceTimersByTimeAsync(500)

    const failure = required(dialog(), 'failure')

    expect(failure.textContent).toContain('Could not delete this autosave.')
    expect(runtime.FS.unlink).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/\/goonk-auto\.vsgm1$/),
    )

    await answer('Close')
    await vi.advanceTimersByTimeAsync(500)

    expect(dialog()).toBeNull()
    expect(removeSave.disabled).toBe(false)
    expect(mapCard().disabled).toBe(false)
    expect(mapCard().textContent).toContain('goonk-auto')
  } finally {
    delete runtime.FS
    delete runtime.goonkTemporaryStorage
  }
})

it('keeps a standard adventure launch pending through a superseded menu snapshot', async () => {
  const map = { index: 4, name: 'Dragon Pass', width: 144, castleChoice: true }

  await receive({ mode: 'menu' })
  await receive({
    mode: 'lobby',
    lobbyReady: true,
    selectedMap: map.name,
    maps: [map],
  })

  const command = environment.runtime._vcmiMobileCommand
  const launch = start()

  command.mockClear()
  await player.user.click(launch)
  await Promise.resolve()

  expect(command).toHaveBeenCalledExactlyOnceWith(22, 0, 0, 0, 0, 0)
  expect(launch.getAttribute('aria-busy')).toBe('true')

  await receive({ mode: 'menu' })

  expect(application.dataset.mode).toBe('lobby')
  expect(launch.disabled).toBe(true)

  await player.user.click(launch)

  await receive({ mode: 'map', turn: true, day: 1 })

  expect(application.dataset.mode).toBe('map')
  expect(launch.hasAttribute('aria-busy')).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})

it('offers a single restart for a stalled menu launch once the game is visible again', async () => {
  await receive({ mode: 'menu' })

  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()

  const newGame = player.button('New adventure')

  const retry = () => player.findButton('Restart and try again')

  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)

  try {
    const savedGames = player.button('Load game')

    await player.user.dblClick(newGame)
    await player.user.click(savedGames)

    expect(command).toHaveBeenCalledExactlyOnceWith(20, 0, 0, 0, 0, 0)
    expect(newGame.disabled).toBe(true)

    vi.advanceTimersByTime(26_000)

    expect(retry()).toBeNull()
  } finally {
    hidden.mockRestore()
  }

  vi.advanceTimersByTime(500)

  const restart = await screen.findByRole<HTMLButtonElement>('button', {
    name: 'Restart and try again',
  })
  const assign = vi.fn()

  vi.stubGlobal('location', {
    href: 'https://example.test/game/?mobile=1',
    assign,
  })
  await player.user.click(restart)
  await player.user.click(restart)

  expect(restart.disabled).toBe(true)
  expect(assign).toHaveBeenCalledExactlyOnceWith(
    'https://example.test/game/?mobile=1&new-game=1',
  )
  expect(command).toHaveBeenCalledOnce()

  await receive({ mode: 'map', turn: true })

  expect(retry()).toBeNull()

  await player.user.click(restart)

  expect(assign).toHaveBeenCalledOnce()
})
