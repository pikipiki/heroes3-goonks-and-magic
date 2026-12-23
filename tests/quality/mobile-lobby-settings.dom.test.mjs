import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mjs'
import { closeGame, openGame } from './mobile-game-fixtures.mjs'

let environment
let application
let player

const start = () => player.button(/^(?:Start adventure|Load game)$/u)
const mapCard = () =>
  player.button(/(?:Browse maps|Choose save) ›$|Please wait…$/u)
const setting = (control) => control.closest('[aria-busy]')
const picker = () => within(screen.getByRole('dialog'))

async function pickFrom(card, name) {
  await player.user.click(card)
  await vi.advanceTimersByTimeAsync(100)
  await player.user.click(picker().getByRole('button', { name }))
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

it('waits for the scenario catalogue before defaulting to a smaller map', () => {
  const command = environment.runtime._vcmiMobileCommand
  const scenario = { index: 4, name: 'Dragon Pass', width: 72 }
  const lobby = {
    mode: 'lobby',
    lobbyReady: true,
    maps: [scenario],
    selectedMap: '',
    difficulty: 1,
  }
  sendState({ mode: 'menu' }, environment)
  command.mockClear()

  sendState({ ...lobby, mapsLoading: true }, environment)
  expect(start().disabled).toBe(true)
  const footer = within(application).getByRole('contentinfo')
  expect(within(footer).getByText('Loading scenarios…')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  sendState({ ...lobby, mapsLoading: false }, environment)
  expect(command).toHaveBeenCalledExactlyOnceWith(24, 4, 0, 0, 0, 0)
  expect(start().disabled).toBe(true)
  sendState({ ...lobby, selectedMap: scenario.name }, environment)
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
  sendState(lobby, environment)
  const hard = () => screen.getByRole('radio', { name: 'Difficile' })
  const castle = () => player.button(/^Starting faction/u)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()

  await player.user.click(hard())
  await pickFrom(castle(), /^Rampart/u)
  expect(command.mock.calls).toEqual([
    [25, 2, 0, 0, 0, 0],
    [37, 1, 0, 0, 0, 0],
  ])
  sendState(lobby, environment)
  expect(setting(hard()).getAttribute('aria-busy')).toBe('true')
  expect(setting(castle()).getAttribute('aria-busy')).toBe('true')
  expect(hard().checked).toBe(true)
  expect(castle().textContent).toContain('Rampart')
  expect(mapCard().disabled).toBe(true)
  expect(start().disabled).toBe(true)

  sendState({ ...lobby, selectedFaction: 1 }, environment)
  expect(setting(castle()).getAttribute('aria-busy')).toBe('false')
  expect(castle().disabled).toBe(false)
  expect(hard().disabled).toBe(true)
  expect(start().disabled).toBe(true)

  sendState({ ...lobby, selectedFaction: 1, difficulty: 2 }, environment)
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
  sendState({ mode: 'menu' }, environment)
  sendState(lobby, environment)
  const command = environment.runtime._vcmiMobileCommand
  await player.press('Random map generator')
  const generate = player.button('Generate and start')
  await player.press(/^Increase Human players/u)
  const humans = player.button(/^Increase Human players/u).parentElement
  expect(within(humans).getByRole('status').textContent).toMatch(/^2/u)
  command.mockClear()
  await player.user.click(generate)
  expect(command).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)
  expect(generate.disabled).toBe(true)

  sendState({ mode: 'menu' }, environment)
  expect(application.dataset.mode).toBe('lobby')
  expect(player.button('Generate and start')).toBe(generate)
  expect(command).toHaveBeenLastCalledWith(20, 2, 0, 0, 0, 0)
  sendState({ ...lobby, lobbyHumanCount: 2, selectedMap: '' }, environment)
  expect(command).toHaveBeenLastCalledWith(24, map.index, 0, 0, 0, 0)
  expect(within(humans).getByRole('status').textContent).toMatch(/^2/u)

  sendState({ ...lobby, lobbyHumanCount: 2 }, environment)
  expect(command).toHaveBeenLastCalledWith(48, 2, 2, 144, 0, 0)
  sendState(
    {
      ...lobby,
      customMap: true,
      customMapOptions: { players: 2, humans: 2, size: 144, levels: 1 },
    },
    environment,
  )
  expect(command).toHaveBeenLastCalledWith(22, 0, 0, 0, 0, 0)
  sendState({ mode: 'map', turn: true }, environment)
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
  sendState(
    {
      mode: 'load',
      lobbyReady: true,
      selectedIndex: 0,
      maps: [{ index: 0, name: 'goonk-auto', file: 'saves/goonk-auto.vsgm1' }],
    },
    environment,
  )
  const removeSave = player.button('Supprimer la sauvegarde automatique')
  const dialog = () => screen.queryByRole('dialog')
  const answer = (name) =>
    player.user.click(within(dialog()).getByRole('button', { name }))
  try {
    await player.user.click(removeSave)
    expect(removeSave.disabled).toBe(true)
    await answer('Delete')
    await vi.advanceTimersByTimeAsync(500)
    expect(dialog().textContent).toContain('Could not delete this autosave.')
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
  sendState({ mode: 'menu' }, environment)
  sendState(
    {
      mode: 'lobby',
      lobbyReady: true,
      selectedMap: map.name,
      maps: [map],
    },
    environment,
  )
  const command = environment.runtime._vcmiMobileCommand
  const launch = start()
  command.mockClear()
  await player.user.click(launch)
  await Promise.resolve()
  expect(command).toHaveBeenCalledExactlyOnceWith(22, 0, 0, 0, 0, 0)
  expect(launch.getAttribute('aria-busy')).toBe('true')
  sendState({ mode: 'menu' }, environment)
  expect(application.dataset.mode).toBe('lobby')
  expect(launch.disabled).toBe(true)
  await player.user.click(launch)

  sendState({ mode: 'map', turn: true, day: 1 }, environment)
  expect(application.dataset.mode).toBe('map')
  expect(launch.hasAttribute('aria-busy')).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})

it('offers a single restart for a stalled menu launch once the game is visible again', async () => {
  sendState({ mode: 'menu' }, environment)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  const newGame = player.button('Nouvelle aventure')
  const menu = newGame.parentElement
  const retry = () => player.findButton('Restart and try again')
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  try {
    const queuedLoad = player.button('Charger une partie').cloneNode()
    await player.user.click(newGame)
    await player.user.click(newGame)
    menu.append(queuedLoad)
    queuedLoad.click()
    queuedLoad.remove()
    expect(command).toHaveBeenCalledExactlyOnceWith(20, 0, 0, 0, 0, 0)
    expect(newGame.disabled).toBe(true)
    vi.advanceTimersByTime(26_000)
    expect(retry()).toBeNull()
  } finally {
    hidden.mockRestore()
  }

  vi.advanceTimersByTime(500)
  const restart = retry()
  expect(restart).not.toBeNull()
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

  sendState({ mode: 'map', turn: true }, environment)
  const obsoleteRestart = restart.cloneNode(false)
  obsoleteRestart.disabled = false
  menu.append(obsoleteRestart)
  obsoleteRestart.click()
  obsoleteRestart.remove()
  expect(assign).toHaveBeenCalledOnce()
})

it.each([
  { mode: 'lobby', action: 24, index: 4 },
  { mode: 'load', action: 27, index: 0 },
])(
  'ignores a cleared scenario choice in $mode',
  async ({ mode, action, index }) => {
    const command = environment.runtime._vcmiMobileCommand
    const scenario = {
      index,
      name: 'Dragon Pass',
      width: 144,
      file: 'Saves/Dragon Pass.vsgm1',
    }
    const options = {
      mode,
      lobbyReady: true,
      difficulty: 1,
      maps: [scenario],
      selectedMap: scenario.name,
      selectedIndex: scenario.index,
    }
    sendState({ mode: 'menu' }, environment)
    sendState(options, environment)
    command.mockClear()

    const field = within(application).getByRole('combobox', { name: 'Carte' })
    field.append(new Option())
    await player.user.selectOptions(field, '')
    expect(field.value).toBe('')
    expect(command).not.toHaveBeenCalled()
    expect(setting(mapCard()).getAttribute('aria-busy')).toBe('false')

    await pickFrom(mapCard(), /Dragon Pass/u)
    expect(command).toHaveBeenCalledExactlyOnceWith(
      action,
      scenario.index,
      0,
      0,
      0,
      0,
    )
  },
)
