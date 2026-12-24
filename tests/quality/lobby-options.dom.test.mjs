import { userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { createLobbyOptions } from '../../web/lobby-options.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { sendLateEvent } from './browser-signal-fixtures.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mjs'

afterEach(() => {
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
    '<button data-ui="begin">Begin</button><select id="mobile-faction-select" aria-label="Faction"><option value="2">Tower</option></select><div class="lobby-extra-options"></div>'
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
    area: menu.lastElementChild,
    command,
    onChange,
    lobby,
    setState(next) {
      current = next
    },
  }
}

const field = (menu, label) => within(menu).getByLabelText(label)
const generator = (menu) =>
  within(menu).getByRole('button', { name: 'Random map generator' })
const generateButton = (menu) =>
  within(menu).getByRole('button', {
    name: /^(?:Generate and start|Générer et commencer)$/u,
  })
const playersLabel = 'Players on the new map'
const humansLabel = 'Human players on the new map (hotseat)'

async function expectCustomPlayerCounts(user, menu) {
  const players = field(menu, playersLabel)
  const humans = field(menu, humansLabel)
  expect(players.value).toBe('4')
  expect(humans.value).toBe('2')
  await user.selectOptions(players, '2')
  expect(humans.value).toBe('2')
  await user.selectOptions(players, '3')
  await user.selectOptions(humans, '3')
  await user.selectOptions(players, '2')
  expect(humans.value).toBe('1')
}

it('renders custom map accordion, restores drafts, handles player castle/income changes and language switches', async () => {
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
  const user = userEvent.setup()
  const { menu, area, command, lobby } = setupLobby(baseState)
  lobby.update({ mode: 'map' })
  lobby.update(baseState)

  await user.click(generator(menu))
  await expectCustomPlayerCounts(user, menu)

  const castleSel = field(menu, 'Red One')
  expect(castleSel.value).toBe('1')
  await user.selectOptions(castleSel, 'Rampart')
  expect(command).toHaveBeenCalledWith(57, 0, 2)

  const incomeSel = field(menu, 'Income for Red One')
  await user.selectOptions(incomeSel, '85 %')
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
  expect(generateButton(menu).textContent).toBe('Générer et commencer')
  expect(
    within(menu).queryByText('Players and castles on the selected map'),
  ).toBeNull()
  expect(castleSel.isConnected).toBe(false)
  command.mockClear()
  sendLateEvent(castleSel, 'change')
  sendLateEvent(incomeSel, 'change')
  expect(command).not.toHaveBeenCalled()

  window.history.replaceState({}, '', '/?custom-game=[0,0,999,0]')
  area.remove()
  lobby.update({
    ...baseState,
    players: [{ color: 1, name: null, faction: -1 }],
  })
  field(menu, 'Revenus de').remove()
  within(menu).getByRole('combobox', { name: '' }).remove()
  lobby.update({
    ...baseState,
    players: [{ color: 1, name: null, faction: -1 }],
  })
  window.history.replaceState({}, '', '/?custom-game=bad-json')
  generator(menu).closest('.custom-game-options').remove()
  lobby.update({
    ...baseState,
    players: [{ color: 2, name: 'Blue', faction: -1 }],
  })
  expect(field(menu, 'Blue')).toBeTruthy()
})

async function triggerStarting(user, menu, lobby) {
  await user.click(generateButton(menu))
  lobby.observe({
    mode: 'lobby',
    customMap: true,
    customMapOptions: { players: 2, humans: 1, size: 144, levels: 1 },
    factions: [],
  })
}

it('drives reopen, map selection, custom map configuration, wog rule sync and start flow', async () => {
  const user = userEvent.setup()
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

  await user.click(generator(menu))
  await user.selectOptions(field(menu, playersLabel), '3')
  await user.selectOptions(field(menu, humansLabel), '2')
  await user.click(
    within(menu).getByRole('checkbox', { name: 'Underground level' }),
  )
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota')
  })
  await user.click(generateButton(menu))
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

it('handles direct configure, dialog failures, non-lobby abort, timeouts and disabled guards', async () => {
  const limits = controlNetworkLimits()
  const user = userEvent.setup()
  const ready = {
    mode: 'lobby',
    lobbyReady: true,
    lobbyHumanCount: 1,
    difficulty: null,
    selectedMap: 'Solo',
  }
  const { menu, command, onChange, lobby, setState } = setupLobby(ready)
  lobby.update(ready)
  field(menu, 'Faction').remove()
  await user.click(generator(menu))

  await user.click(generateButton(menu))
  expect(command).toHaveBeenCalledWith(48, 2, 1, 144, 0, -1)
  await user.click(generateButton(menu))
  lobby.observe({ mode: 'dialog' })
  expect(lobby.error).toContain('Could not prepare')

  localeSession.language = 'fr'
  await user.click(generateButton(menu))
  lobby.observe({ mode: 'dialog' })
  expect(lobby.error).toContain('Impossible')

  await user.click(generateButton(menu))
  await reachLimit(limits, 30000)
  expect(lobby.error).toContain('Impossible')
  expect(onChange).toHaveBeenCalled()

  localeSession.language = 'en'
  await user.click(generateButton(menu))
  await reachLimit(limits, 30000)
  expect(lobby.error).toContain('Could not prepare')

  await user.click(generateButton(menu))
  lobby.observe({ mode: 'menu' })
  expect(lobby.pending).toBe(false)

  await triggerStarting(user, menu, lobby)
  expect(lobby.starting).toBe(true)
  lobby.observe({ mode: 'dialog', sessionState: 2 })
  expect(lobby.error).toContain('random map')

  localeSession.language = 'fr'
  await triggerStarting(user, menu, lobby)
  lobby.observe({ mode: 'dialog', sessionState: 2 })
  expect(lobby.error).toContain('carte aléatoire')

  await triggerStarting(user, menu, lobby)
  await reachLimit(limits, 90000)
  expect(lobby.error).toContain('trop de temps')

  localeSession.language = 'en'
  await triggerStarting(user, menu, lobby)
  await reachLimit(limits, 90000)
  expect(lobby.error).toContain('too long')

  await triggerStarting(user, menu, lobby)
  lobby.observe({ mode: 'lobby', sessionState: 6, heroId: 7 })
  expect(lobby.pending).toBe(false)

  setState({ ...ready, lobbyReady: false })
  await user.click(generateButton(menu))
  expect(lobby.pending).toBe(false)
})

it('frees the map generator when the launch is abandoned', async () => {
  const limits = controlNetworkLimits()
  const user = userEvent.setup()
  const initial = { mode: 'lobby', lobbyReady: true, lobbyHumanCount: 1 }
  const { menu, lobby, onChange } = setupLobby(initial)
  lobby.update(initial)
  await triggerStarting(user, menu, lobby)
  expect(lobby.starting).toBe(true)
  lobby.abandon()
  expect([lobby.starting, lobby.pending, lobby.error]).toEqual([
    false,
    false,
    '',
  ])
  onChange.mockClear()
  await reachLimit(limits, 30000, 90000)
  expect(onChange).not.toHaveBeenCalled()
  expect(lobby.error).toBe('')
})
