import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createOnlineLobby } from '../../web/online-lobby.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  delete window.Module
  localeSession.language = 'en'
})

function setupMatchLobby(language = 'en') {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  window.Module = {
    HEAPU8: new Uint8Array(64),
    _malloc: vi.fn(() => 8),
    _free: vi.fn(),
    _vcmiOnlineRoomAction: vi.fn(),
  }
  const lobby = createOnlineLobby(root, command, vi.fn(), vi.fn())
  lobby.update({ mode: 'online-lobby', onlinePage: 'browser' })
  const panel = root.querySelector('.online-lobby')
  return { panel, lobby, command }
}

it('selects default preferred scenario, opens scenario picker and confirms map change', () => {
  vi.useFakeTimers()
  const { panel, lobby, command } = setupMatchLobby('en')
  lobby.openScenarios()

  const scenarios = [
    {
      index: 0,
      name: 'Alpha Map',
      path: 'maps/a.h3m',
      width: 72,
      height: 72,
      players: 2,
      humanCastleChoices: 2,
      castleChoice: false,
    },
    {
      index: 1,
      name: 'Small Duel',
      path: 'maps/s.h3m',
      width: 36,
      height: 36,
      players: 2,
      humanCastleChoices: 2,
      castleChoice: true,
    },
  ]
  const baseMatch = {
    mode: 'online-lobby',
    onlinePage: 'match',
    onlineHost: true,
    onlineLoading: false,
    onlineRoomLimit: 2,
    onlinePlayerCount: 2,
    onlinePlayers: ['Alice', 'Bob'],
    onlineScenarios: scenarios,
    onlineScenarioIndex: 0,
    selectedMap: 'Alpha Map',
    onlineScenarioFits: true,
    onlineFactions: [
      { id: 0, name: 'Castle' },
      { id: 1, name: 'Tower' },
    ],
    onlineRandomFaction: true,
    onlineFaction: -1,
    onlineTurnMinutes: 0,
    onlineCheatsAllowed: false,
  }
  lobby.update(baseMatch)
  expect(command).toHaveBeenCalledWith(84, 1)

  const settled = {
    ...baseMatch,
    onlineScenarioIndex: 1,
    selectedMap: 'Small Duel',
  }
  lobby.update(settled)
  panel.querySelector('[data-room-action="scenario"]').click()
  expect(panel.dataset.onlineView).toBe('scenario')
  const scenarioSearch = panel.querySelector('[data-online-scenario-search]')
  scenarioSearch.value = 'Small'
  scenarioSearch.dispatchEvent(new Event('input', { bubbles: true }))
  expect(panel.querySelector('[data-no-players]')).toBeNull()
  panel.querySelector('[data-room-id="1"]').click()
  expect(panel.dataset.onlineView).toBe('match')

  lobby.openScenarios()
  panel.querySelector('[data-room-id="0"]').click()
  expect(command).toHaveBeenCalledWith(84, 0)
  lobby.update({ ...settled, onlineScenarioIndex: 0, selectedMap: 'Alpha Map' })
  expect(panel.dataset.onlineView).toBe('match')

  lobby.openScenarios()
  expectEmptyCatalogueAfterLoading(lobby, panel, settled)
})

function expectEmptyCatalogueAfterLoading(lobby, panel, settled) {
  const loading = {
    ...settled,
    onlineScenarioIndex: 0,
    mapsLoading: true,
    onlineScenarios: undefined,
  }
  lobby.update(loading)
  lobby.update(loading)
  expect(panel.querySelector('.lobby-picker-empty')).toBeNull()
  const notice = panel.querySelector('[data-online-scenario-loading]')
  expect(notice.textContent).toBe('Loading scenarios…')
  lobby.update({ ...loading, mapsLoading: false })
  expect(panel.querySelector('[data-online-scenario-loading]')).toBeNull()
  expect(notice.isConnected).toBe(false)
  expect(panel.querySelector('.lobby-picker-empty').textContent).toBe(
    'No maps match your filters.',
  )
}

const fallbackMatch = {
  mode: 'online-lobby',
  onlinePage: 'match',
  onlineHost: true,
  onlineLoading: false,
  onlineRoomLimit: 2,
  onlinePlayerCount: 2,
  onlinePlayers: ['Alice', 'Bob'],
  mapsLoading: false,
  onlineScenarios: [
    {
      index: 5,
      name: 'Arena',
      path: 'maps/arena.h3m',
      width: 72,
      height: 72,
      players: 2,
      humanCastleChoices: 2,
    },
  ],
  onlineScenarioIndex: 2,
  selectedMap: '',
  onlineScenarioFits: false,
  onlineFactions: [
    { id: 0, name: 'Château' },
    { id: 1, name: 'Tour' },
  ],
  onlineRandomFaction: false,
  onlineFaction: 0,
  onlineTurnMinutes: 2,
  onlineCheatsAllowed: true,
}

it('handles match host/guest controls, fallback scenario selection, timer, cheats, save and start', () => {
  vi.useFakeTimers()
  const { panel, lobby, command } = setupMatchLobby('fr')

  lobby.update(fallbackMatch)
  expect(command).toHaveBeenCalledWith(84, 5)

  const ready = {
    ...fallbackMatch,
    onlineScenarioIndex: 5,
    selectedMap: 'Arena',
    onlineScenarioFits: true,
  }
  lobby.update(ready)
  const factionSelect = panel.querySelector('[data-online-faction]')
  factionSelect.value = '1'
  factionSelect.dispatchEvent(new Event('change', { bubbles: true }))
  expect(command).toHaveBeenCalledWith(37, 1)

  const cheatsBox = panel.querySelector('[data-online-cheats]')
  cheatsBox.checked = false
  cheatsBox.dispatchEvent(new Event('change', { bubbles: true }))
  cheatsBox.checked = true
  cheatsBox.dispatchEvent(new Event('change', { bubbles: true }))
  expect(command).toHaveBeenCalledWith(97, 0)
  expect(command).toHaveBeenCalledWith(97, 1)

  panel.querySelector('[data-room-action="classic"]').click()
  expect(panel.isConnected).toBe(false)
  command.mockClear()
  factionSelect.dispatchEvent(new Event('change', { bubbles: true }))
  cheatsBox.dispatchEvent(new Event('change', { bubbles: true }))
  expect(command).not.toHaveBeenCalled()
  lobby.show()
  expect(panel.isConnected).toBe(true)

  panel.querySelector('[data-room-action="timer"]').click()
  expect(command).toHaveBeenCalledWith(79, 3)
  panel.querySelector('[data-room-action="start"]').click()
  expect(command).toHaveBeenCalledWith(22)
  vi.advanceTimersByTime(6100)

  lobby.update({
    ...ready,
    onlineLoading: true,
    onlineSaveAvailable: true,
    onlineCanResume: true,
  })
  panel.querySelector('[data-room-action="save"]').click()
  expect(command).toHaveBeenCalledWith(80)
  expect(panel.querySelector('[data-room-action="start"]').textContent).toBe(
    'Reprendre',
  )

  lobby.update({ ...ready, onlineTurnMinutes: 0, onlineLoading: false })
  panel.querySelector('[data-room-action="timer"]').click()
  expect(command).toHaveBeenCalledWith(79, 1)

  lobby.update({
    ...ready,
    onlineHost: false,
    onlinePlayerCount: 1,
    onlinePlayers: [],
    onlineRoomLimit: 0,
    onlineFactions: [],
  })
  expect(panel.textContent).toContain('En attente du lancement')
})

it('waits while scenarios load and skips command when default scenario already matches', () => {
  const { lobby, command } = setupMatchLobby('en')
  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'match',
    onlineHost: true,
    onlineLoading: false,
    onlineRoomLimit: 2,
    mapsLoading: true,
    onlineScenarios: undefined,
  })
  expect(command).not.toHaveBeenCalled()
  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'match',
    onlineHost: true,
    onlineLoading: false,
    onlineRoomLimit: 2,
    mapsLoading: false,
    onlineScenarioIndex: 1,
    onlineScenarios: [
      { index: 1, name: 'Small', width: 36, height: 36, castleChoice: true },
    ],
  })
  expect(command).not.toHaveBeenCalled()
})

it('keeps a fitting visible scenario and lists unnamed players as blank', () => {
  const { panel, lobby, command } = setupMatchLobby('en')
  lobby.update({
    ...fallbackMatch,
    onlinePlayers: ['Alice', null],
    selectedMap: 'Arena',
    onlineScenarioFits: true,
  })
  expect(command).not.toHaveBeenCalledWith(84, expect.anything())
  const names = [...panel.querySelectorAll('li')].map(
    (item) => item.textContent,
  )
  expect(names).toContain('')
})

it('protects the name of the chosen game from translation', () => {
  const { panel, lobby } = setupMatchLobby('fr')
  const row = (name) => screen.getByText(name).getAttribute('translate')
  lobby.update({ ...fallbackMatch, onlineLoading: true, selectedMap: 'Castle' })
  expect(row('Castle')).toBe('no')
  lobby.update({ ...fallbackMatch, onlineLoading: true, selectedMap: '' })
  expect(row('Aucun scénario sélectionné.')).toBeNull()
  expect(panel.dataset.onlineView).toBe('match')
})
