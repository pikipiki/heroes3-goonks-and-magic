import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createOnlineLobby } from '../../web/online-lobby.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { sendLateEvent } from './browser-signal-fixtures.mts'
import {
  chooseOption,
  materialField,
  playerControls,
} from './mobile-user-fixtures.mjs'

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

  const panel = screen.getByRole('region')

  return { panel, player: playerControls(root), lobby, command }
}

it('selects default preferred scenario, opens scenario picker and confirms map change', async () => {
  vi.useFakeTimers()

  const { panel, player, lobby, command } = setupMatchLobby('en')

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
  await player.press('Choose a scenario')

  expect(panel.dataset.onlineView).toBe('scenario')

  await player.user.type(screen.getByRole('searchbox'), 'Small')

  expect(player.findButton(/Alpha Map/u)).toBeNull()
  expect(screen.getByRole('status').textContent).toBe('1 map')

  await player.press(/Small Duel/u)

  expect(panel.dataset.onlineView).toBe('match')

  lobby.openScenarios()
  await player.press(/Alpha Map/u)

  expect(command).toHaveBeenCalledWith(84, 0)

  lobby.update({ ...settled, onlineScenarioIndex: 0, selectedMap: 'Alpha Map' })

  expect(panel.dataset.onlineView).toBe('match')

  lobby.openScenarios()
  expectEmptyCatalogueAfterLoading(lobby, settled)
})

function expectEmptyCatalogueAfterLoading(lobby, settled) {
  const loading = {
    ...settled,
    onlineScenarioIndex: 0,
    mapsLoading: true,
    onlineScenarios: undefined,
  }

  lobby.update(loading)
  lobby.update(loading)

  const emptyNotice = 'No maps match your filters.'

  expect(screen.queryByText(emptyNotice)).toBeNull()

  const notice = screen.getByText('Loading scenarios…')

  lobby.update({ ...loading, mapsLoading: false })

  expect(screen.queryByText('Loading scenarios…')).toBeNull()
  expect(notice.isConnected).toBe(false)
  expect(screen.getByText(emptyNotice)).toBeTruthy()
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
    { id: 2 },
  ],
  onlineRandomFaction: false,
  onlineFaction: 0,
  onlineTurnMinutes: 2,
  onlineCheatsAllowed: true,
}

it('handles match host/guest controls, fallback scenario selection, timer, cheats, save and start', async () => {
  vi.useFakeTimers()

  const { panel, player, lobby, command } = setupMatchLobby('fr')

  lobby.update(fallbackMatch)

  expect(command).toHaveBeenCalledWith(84, 5)

  const ready = {
    ...fallbackMatch,
    onlineScenarioIndex: 5,
    selectedMap: 'Arena',
    onlineScenarioFits: true,
  }

  lobby.update(ready)

  const factionSelect = within(panel).getByDisplayValue('Château')

  await chooseOption(await materialField('Ton château'), 'Tour')

  expect(command).toHaveBeenCalledWith(37, 1)

  const cheatsBox = screen.getByRole('checkbox', {
    name: 'Autoriser la triche',
  })

  await player.user.click(cheatsBox)
  await player.user.click(cheatsBox)

  expect(command).toHaveBeenCalledWith(97, 0)
  expect(command).toHaveBeenCalledWith(97, 1)

  await player.choose(panel, 'Vue classique')

  expect(panel.isConnected).toBe(false)

  command.mockClear()
  sendLateEvent(factionSelect, 'change')
  sendLateEvent(cheatsBox, 'change')

  expect(command).not.toHaveBeenCalled()

  lobby.show()

  expect(panel.isConnected).toBe(true)

  await player.press(/^Chrono/u)

  expect(command).toHaveBeenCalledWith(79, 3)

  await player.press('Commencer')

  expect(command).toHaveBeenCalledWith(22)

  vi.advanceTimersByTime(6100)

  lobby.update({
    ...ready,
    onlineLoading: true,
    onlineSaveAvailable: true,
    onlineCanResume: true,
  })
  await player.choose(panel, 'Dernière sauvegarde en ligne')

  expect(command).toHaveBeenCalledWith(80)
  expect(player.button('Reprendre')).toBeTruthy()

  lobby.update({ ...ready, onlineTurnMinutes: 0, onlineLoading: false })
  await player.press(/^Chrono/u)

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
  const { lobby, command } = setupMatchLobby('en')

  lobby.update({
    ...fallbackMatch,
    onlinePlayers: ['Alice', null],
    selectedMap: 'Arena',
    onlineScenarioFits: true,
  })

  expect(command).not.toHaveBeenCalledWith(84, expect.anything())

  const names = screen.getAllByRole('listitem').map((item) => item.textContent)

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

it('returns the turn timer to no limit after ten minutes', async () => {
  const { player, lobby, command } = setupMatchLobby('en')

  lobby.update({
    ...fallbackMatch,
    onlineHost: true,
    onlineLoading: false,
    onlineScenarioFits: true,
    onlineRoomLimit: 2,
    onlineTurnMinutes: 10,
    selectedMap: 'Arena',
  })
  await player.press(/Turn timer/u)

  expect(command).toHaveBeenLastCalledWith(79, 0)
})

it('keeps the scenario picker closed while a saved game loads', () => {
  const { panel, lobby } = setupMatchLobby('en')

  lobby.update({ ...fallbackMatch, onlineHost: true, onlineLoading: true })
  lobby.openScenarios()

  expect(panel.dataset.onlineView).toBe('match')
})

it('keeps the current game when a fitting scenario has no name yet', () => {
  const { lobby, command } = setupMatchLobby('en')

  lobby.update({
    ...fallbackMatch,
    onlineHost: true,
    onlineLoading: false,
    onlineRoomLimit: 2,
    onlineScenarioFits: true,
    onlineScenarios: [],
    selectedMap: undefined,
  })

  expect(command).not.toHaveBeenCalledWith(84, expect.anything())
})

it('shows the room without a title for a page it does not know', () => {
  const { panel, lobby } = setupMatchLobby('en')

  lobby.update({ ...fallbackMatch, onlinePage: 'later' })

  expect(panel.textContent).toContain('Players in the room')
  expect(panel.textContent).not.toContain('Your room')
})
