import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let menu

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  menu = document.querySelector('.mobile-menu')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('waits for the selected manual save before enabling a load', () => {
  const command = environment.runtime._vcmiMobileCommand
  const automatic = {
    index: 2,
    name: 'goonk-auto',
    file: 'saves/goonk-auto.vsgm1',
  }
  const manual = { index: 3, name: 'Duel', file: 'saves/duel.vsgm1' }
  const list = {
    mode: 'load',
    lobbyReady: true,
    maps: [automatic, manual],
    selectedIndex: automatic.index,
    selectedMap: automatic.name,
  }
  const start = () => menu.querySelector('[data-ui="begin"]')
  sendState({ mode: 'load', lobbyReady: true }, environment)
  expect(menu.querySelector('.lobby-choice-card').disabled).toBe(true)
  expect(menu.querySelector('#mobile-map-select').options).toHaveLength(0)
  expect(start().disabled).toBe(true)

  sendState(list, environment)
  const choice = menu.querySelector('#mobile-map-select')
  expect(menu.querySelector('.lobby-choice-card').disabled).toBe(false)
  expect(menu.querySelector('[data-delete-solo-autosave]').hidden).toBe(false)
  command.mockClear()

  choice.value = String(manual.index)
  choice.dispatchEvent(new Event('change', { bubbles: true }))
  expect(command).toHaveBeenCalledExactlyOnceWith(27, manual.index, 0, 0, 0, 0)
  sendState(list, environment)
  expect(choice.value).toBe(String(manual.index))
  expect(start().disabled).toBe(true)

  sendState(
    { ...list, selectedIndex: manual.index, selectedMap: manual.name },
    environment,
  )
  expect(menu.querySelector('[data-delete-solo-autosave]').hidden).toBe(true)
  expect(start().disabled).toBe(false)
  expect(start().textContent).toBe('Load game')
  expect(command).toHaveBeenCalledTimes(1)
})

it('waits for the scenario catalogue before defaulting to a smaller map', () => {
  const command = environment.runtime._vcmiMobileCommand
  const start = () => menu.querySelector('[data-ui="begin"]')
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
  expect(menu.querySelector('.lobby-status').textContent).toBe(
    'Loading scenarios…',
  )
  expect(command).not.toHaveBeenCalled()

  sendState({ ...lobby, mapsLoading: false }, environment)
  expect(command).toHaveBeenCalledExactlyOnceWith(24, 4, 0, 0, 0, 0)
  expect(start().disabled).toBe(true)
  sendState({ ...lobby, selectedMap: scenario.name }, environment)
  expect(start().disabled).toBe(false)
  expect(menu.querySelector('#mobile-map-select').value).toBe('4')
  expect(command).toHaveBeenCalledTimes(1)
})

it('waits for the native difficulty and faction receipts independently', () => {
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
  const mapChoice = menu.querySelector('#mobile-map-select')
  const difficulty = menu.querySelector('#mobile-difficulty')
  const faction = menu.querySelector('#mobile-faction-select')
  const start = () => menu.querySelector('[data-ui="begin"]')
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()

  difficulty.value = '2'
  difficulty.dispatchEvent(new Event('change', { bubbles: true }))
  faction.value = '1'
  faction.dispatchEvent(new Event('change', { bubbles: true }))
  expect(command.mock.calls).toEqual([
    [25, 2, 0, 0, 0, 0],
    [37, 1, 0, 0, 0, 0],
  ])
  sendState(lobby, environment)
  expect(difficulty.dataset.updating).toBe('true')
  expect(faction.dataset.updating).toBe('true')
  expect(difficulty.value).toBe('2')
  expect(faction.value).toBe('1')
  expect(mapChoice.disabled).toBe(true)
  expect(start().disabled).toBe(true)

  sendState({ ...lobby, selectedFaction: 1 }, environment)
  expect(faction.dataset.updating).toBe('false')
  expect(faction.disabled).toBe(false)
  expect(difficulty.disabled).toBe(true)
  expect(start().disabled).toBe(true)

  sendState({ ...lobby, selectedFaction: 1, difficulty: 2 }, environment)
  expect(difficulty.dataset.updating).toBe('false')
  expect(difficulty.disabled).toBe(false)
  expect(mapChoice.disabled).toBe(false)
  expect(start().disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(2)
})

it('keeps the random map form on screen during native hotseat setup', () => {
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
  const app = document.querySelector('#mobile-app')
  const command = environment.runtime._vcmiMobileCommand
  const form = menu.querySelector('.custom-game-options')
  const humans = form.querySelector('[data-custom-humans]')
  const generate = form.querySelector('[data-custom-generate]')
  form.querySelector('[data-ui-accordion-summary]').click()
  humans.value = '2'
  humans.dispatchEvent(new Event('change', { bubbles: true }))
  command.mockClear()
  generate.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)
  expect(generate.disabled).toBe(true)

  sendState({ mode: 'menu' }, environment)
  expect(app.dataset.mode).toBe('lobby')
  expect(form.isConnected).toBe(true)
  expect(command).toHaveBeenLastCalledWith(20, 2, 0, 0, 0, 0)
  sendState({ ...lobby, lobbyHumanCount: 2, selectedMap: '' }, environment)
  expect(command).toHaveBeenLastCalledWith(24, map.index, 0, 0, 0, 0)
  expect(humans.value).toBe('2')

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
  expect(app.dataset.mode).toBe('map')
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
  const removeSave = menu.querySelector('[data-delete-solo-autosave]')
  const dialog = () => document.querySelector('.MuiDialog-root [role="dialog"]')
  const action = (label) =>
    [...dialog().querySelectorAll('button')].find(
      (button) => button.textContent.trim() === label,
    )
  try {
    removeSave.click()
    expect(removeSave.disabled).toBe(true)
    action('Delete').click()
    await vi.advanceTimersByTimeAsync(500)
    expect(dialog().textContent).toContain('Could not delete this autosave.')
    expect(runtime.FS.unlink).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/\/goonk-auto\.vsgm1$/),
    )
    action('Close').click()
    await vi.advanceTimersByTimeAsync(500)
    expect(dialog()).toBeNull()
    expect(removeSave.disabled).toBe(false)
    expect(menu.querySelector('#mobile-map-select').value).toBe('0')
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
  const app = document.querySelector('#mobile-app')
  const command = environment.runtime._vcmiMobileCommand
  const start = menu.querySelector('[data-ui="begin"]')
  command.mockClear()
  start.click()
  await Promise.resolve()
  expect(command).toHaveBeenCalledExactlyOnceWith(22, 0, 0, 0, 0, 0)
  expect(start.getAttribute('aria-busy')).toBe('true')
  sendState({ mode: 'menu' }, environment)
  expect(app.dataset.mode).toBe('lobby')
  expect(start.disabled).toBe(true)
  start.click()

  sendState({ mode: 'map', turn: true, day: 1 }, environment)
  expect(app.dataset.mode).toBe('map')
  expect(start.hasAttribute('aria-busy')).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})

it('offers a single restart for a stalled menu launch once the game is visible again', () => {
  sendState({ mode: 'menu' }, environment)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  const newGame = menu.querySelector('[data-action="20"]')
  const retry = () => document.querySelector('[data-ui="restart-launch"]')
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  try {
    newGame.click()
    newGame.click()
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
  restart.click()
  restart.click()
  expect(restart.disabled).toBe(true)
  expect(assign).toHaveBeenCalledExactlyOnceWith(
    'https://example.test/game/?mobile=1&new-game=1',
  )
  expect(command).toHaveBeenCalledOnce()
})
