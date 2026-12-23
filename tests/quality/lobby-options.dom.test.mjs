import { it, expect, vi, afterEach } from 'vitest'
import { createLobbyOptions } from '../../web/lobby-options.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  sessionStorage.clear()
  localeSession.language = 'en'
  window.history.replaceState({}, '', '/')
})

function setupLobby(initialState) {
  let current = initialState
  const menu = document.createElement('div')
  menu.innerHTML =
    '<button data-ui="begin">Begin</button><select id="mobile-faction-select"><option value="2">Tower</option></select><div class="lobby-extra-options"></div>'
  document.body.append(menu)
  const command = vi.fn()
  const onChange = vi.fn()
  const lobby = createLobbyOptions({
    menu,
    getState: () => current,
    command,
    onChange,
  })
  return {
    menu,
    command,
    onChange,
    lobby,
    setState(next) {
      current = next
    },
  }
}

function expectCustomPlayerCounts(menu) {
  const playersSel = menu.querySelector('[data-custom-players]')
  const humansSel = menu.querySelector('[data-custom-humans]')
  expect(playersSel.value).toBe('4')
  expect(humansSel.value).toBe('2')
  playersSel.value = '2'
  playersSel.onchange()
  expect(humansSel.value).toBe('2')
  humansSel.value = '2'
  playersSel.value = '3'
  playersSel.onchange()
  humansSel.value = '3'
  playersSel.value = '2'
  playersSel.onchange()
  expect(humansSel.value).toBe('1')
}

it('renders custom map accordion, restores drafts, handles player castle/income changes and language switches', () => {
  window.history.replaceState({}, '', '/?custom-game=[4,2,108,1]')
  const baseState = {
    mode: 'lobby',
    lobbyReady: true,
    lobbyHumanCount: 1,
    difficulty: 2,
    players: [
      {
        color: 0,
        name: 'Red <One>',
        faction: 1,
        factions: [
          { id: 1, name: 'Castle' },
          { id: 2, name: 'Rampart' },
        ],
        incomePercent: 100,
      },
    ],
  }
  const { menu, command, lobby } = setupLobby(baseState)
  lobby.update({ mode: 'map' })
  lobby.update(baseState)

  expectCustomPlayerCounts(menu)

  const castleSel = menu.querySelector('[data-player-castle="0"]')
  castleSel.value = '1'
  castleSel.onchange()
  expect(command).toHaveBeenCalledWith(57, 0, 1)

  const incomeSel = menu.querySelector('[data-player-income="0"]')
  incomeSel.value = '85'
  incomeSel.onchange()
  expect(command).toHaveBeenCalledWith(1210, 0, 85)
  lobby.update(baseState)
  expect(incomeSel.value).toBe('85')
  lobby.update({
    ...baseState,
    players: [{ ...baseState.players[0], incomePercent: 60 }],
  })
  expect(incomeSel.value).toBe('60')

  localeSession.language = 'fr'
  lobby.update({ ...baseState, players: [] }, true)
  expect(menu.querySelector('[data-custom-generate]').textContent).toBe(
    'Générer et commencer',
  )
  expect(menu.querySelector('.lobby-players')).toBeNull()
  command.mockClear()
  castleSel.onchange()
  incomeSel.onchange()
  expect(command).not.toHaveBeenCalled()

  window.history.replaceState({}, '', '/?custom-game=[0,0,999,0]')
  menu.querySelector('.lobby-extra-options').remove()
  lobby.update({
    ...baseState,
    players: [{ color: 1, name: null, faction: -1 }],
  })
  menu.querySelector('[data-player-castle="1"]').remove()
  menu.querySelector('[data-player-income="1"]').remove()
  lobby.update({
    ...baseState,
    players: [{ color: 1, name: null, faction: -1 }],
  })
  window.history.replaceState({}, '', '/?custom-game=bad-json')
  menu.querySelector('.custom-game-options').remove()
  lobby.update({
    ...baseState,
    players: [{ color: 2, name: 'Blue', faction: -1 }],
  })
  expect(menu.querySelector('[data-player-castle="2"]')).toBeTruthy()
})

function triggerStarting(menu, lobby) {
  menu.querySelector('[data-custom-generate]').click()
  lobby.observe({
    mode: 'lobby',
    customMap: true,
    customMapOptions: { players: 2, humans: 1, size: 144, levels: 1 },
    factions: [],
  })
}

it('drives reopen, map selection, custom map configuration, wog rule sync and start flow', () => {
  vi.useFakeTimers()
  const initial = {
    mode: 'lobby',
    lobbyReady: true,
    lobbyHumanCount: 1,
    selectedMap: 'MapA',
    difficulty: 1,
    wogOptions: [0, 1],
  }
  const { menu, command, lobby } = setupLobby(initial)
  lobby.update(initial)
  expect(lobby.observe(initial)).toBe(false)

  menu.querySelector('[data-custom-players]').value = '3'
  menu.querySelector('[data-custom-players]').onchange()
  menu.querySelector('[data-custom-humans]').value = '2'
  menu.querySelector('[data-custom-underground]').checked = true
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota')
  })
  menu.querySelector('[data-custom-generate]').click()
  expect(lobby.pending).toBe(true)
  expect(command).toHaveBeenCalledWith(0)

  expect(lobby.observe({ mode: 'lobby' })).toBe(true)
  expect(lobby.observe({ mode: 'menu' })).toBe(true)
  expect(command).toHaveBeenCalledWith(20, 2)
  expect(lobby.observe({ mode: 'lobby', lobbyReady: false })).toBe(true)
  expect(
    lobby.observe({
      mode: 'lobby',
      lobbyReady: true,
      maps: [{ index: 4, name: 'FallbackMap' }],
    }),
  ).toBe(true)
  expect(command).toHaveBeenCalledWith(24, 4)
  expect(
    lobby.observe({ mode: 'lobby', lobbyReady: true, maps: [{ index: 0 }] }),
  ).toBe(true)
  expect(
    lobby.observe({ mode: 'lobby', lobbyReady: true, selectedMap: 'MapA' }),
  ).toBe(true)
  expect(command).toHaveBeenCalledWith(48, 3, 2, 144, 1, 2)
  const opts = { players: 3, humans: 2, size: 144, levels: 2 }
  expect(
    lobby.observe({ mode: 'lobby', customMap: false, customMapOptions: opts }),
  ).toBe(true)
  const custom = { mode: 'lobby', customMap: true, customMapOptions: opts }
  lobby.observe({
    ...custom,
    factions: [{ id: 2 }],
    selectedFaction: 0,
    difficulty: 0,
    wogOptions: [1, 1],
  })
  expect(command).toHaveBeenCalledWith(37, 2)
  expect(command).toHaveBeenCalledWith(25, 1)
  expect(command).toHaveBeenCalledWith(109, 0, 0)
  lobby.observe({
    ...custom,
    selectedFaction: 2,
    difficulty: 1,
    wogOptions: [1, 1],
  })
  lobby.observe({
    ...custom,
    selectedFaction: 2,
    difficulty: 1,
    wogOptions: [0, 1],
  })
  expect(lobby.starting).toBe(true)
  expect(command).toHaveBeenCalledWith(22)
  expect(lobby.observe({ mode: 'lobby' })).toBe(false)
  expect(lobby.observe({ mode: 'map' })).toBe(false)
  expect(lobby.pending).toBe(false)
})

it('handles direct configure, dialog failures, non-lobby abort, timeouts and disabled guards', () => {
  vi.useFakeTimers()
  const ready = {
    mode: 'lobby',
    lobbyReady: true,
    lobbyHumanCount: 1,
    difficulty: null,
    selectedMap: 'Solo',
  }
  const { menu, command, onChange, lobby, setState } = setupLobby(ready)
  lobby.update(ready)
  menu.querySelector('#mobile-faction-select').remove()

  menu.querySelector('[data-custom-generate]').click()
  expect(command).toHaveBeenCalledWith(48, 2, 1, 144, 0, -1)
  menu.querySelector('[data-custom-generate]').click()
  lobby.observe({ mode: 'dialog' })
  expect(lobby.error).toContain('Could not prepare')

  localeSession.language = 'fr'
  menu.querySelector('[data-custom-generate]').click()
  lobby.observe({ mode: 'dialog' })
  expect(lobby.error).toContain('Impossible')

  menu.querySelector('[data-custom-generate]').click()
  vi.advanceTimersByTime(31000)
  expect(lobby.error).toContain('Impossible')
  expect(onChange).toHaveBeenCalled()

  localeSession.language = 'en'
  menu.querySelector('[data-custom-generate]').click()
  vi.advanceTimersByTime(31000)
  expect(lobby.error).toContain('Could not prepare')

  menu.querySelector('[data-custom-generate]').click()
  lobby.observe({ mode: 'menu' })
  expect(lobby.pending).toBe(false)

  triggerStarting(menu, lobby)
  expect(lobby.starting).toBe(true)
  lobby.observe({ mode: 'dialog', sessionState: 2 })
  expect(lobby.error).toContain('random map')

  localeSession.language = 'fr'
  triggerStarting(menu, lobby)
  lobby.observe({ mode: 'dialog', sessionState: 2 })
  expect(lobby.error).toContain('carte aléatoire')

  triggerStarting(menu, lobby)
  vi.advanceTimersByTime(91000)
  expect(lobby.error).toContain('trop de temps')

  localeSession.language = 'en'
  triggerStarting(menu, lobby)
  vi.advanceTimersByTime(91000)
  expect(lobby.error).toContain('too long')

  triggerStarting(menu, lobby)
  lobby.observe({ mode: 'lobby', sessionState: 6, heroId: 7 })
  expect(lobby.pending).toBe(false)

  setState({ ...ready, lobbyReady: false })
  menu.querySelector('[data-custom-generate]').click()
  expect(lobby.pending).toBe(false)
})

it('frees the map generator when the launch is abandoned', () => {
  vi.useFakeTimers()
  const initial = {
    mode: 'lobby',
    lobbyReady: true,
    lobbyHumanCount: 1,
    selectedMap: 'MapA',
  }
  const { menu, lobby } = setupLobby(initial)
  lobby.update(initial)
  triggerStarting(menu, lobby)
  expect(lobby.starting).toBe(true)
  const timers = vi.getTimerCount()
  lobby.abandon()
  expect([lobby.starting, lobby.pending, lobby.error]).toEqual([
    false,
    false,
    '',
  ])
  expect(vi.getTimerCount()).toBe(timers - 1)
})
