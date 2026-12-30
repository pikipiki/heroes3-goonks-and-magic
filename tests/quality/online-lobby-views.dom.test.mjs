import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createOnlineLobby } from '../../web/online-lobby.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { playerControls } from './mobile-user-fixtures.mts'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  delete window.Module
  localeSession.language = 'en'
})

const roomPanel = () => screen.queryByRole('region')

const heading = (name) => screen.queryByRole('heading', { name })

const searchField = () => screen.getByRole('searchbox')

const playerInvitations = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.textContent !== 'Back to room')
    .map((button) => [button.textContent, button.disabled])

function setupOnlineLobby(language = 'en') {
  localeSession.language = language

  const root = document.createElement('main')

  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)

  const command = vi.fn()
  const roomAction = vi.fn()
  const free = vi.fn()
  const malloc = vi.fn(() => 16)

  window.Module = {
    HEAPU8: new Uint8Array(256),
    _malloc: malloc,
    _free: free,
    _vcmiOnlineRoomAction: roomAction,
  }

  const refresh = vi.fn()
  const lobby = createOnlineLobby(root, command, refresh, vi.fn())

  lobby.show()

  expect(roomPanel()).toBeNull()

  lobby.update({ mode: 'online-lobby', onlinePage: 'browser' })

  const player = playerControls(root)

  return { root, player, lobby, command, refresh, roomAction, malloc, free }
}

it.each([
  ['en', 'Close', 'Invite players', 'Back to room'],
  ['fr', 'Fermer', 'Inviter des joueurs', 'Retour au salon'],
])(
  'renders one working online lobby close control in %s',
  async (language, closeLabel, inviteLabel, returnLabel) => {
    const { player, lobby, command } = setupOnlineLobby(language)

    const closeControls = () =>
      screen.queryAllByRole('button', { name: closeLabel })

    const headerButtons = () =>
      within(screen.getByRole('banner'))
        .queryAllByRole('button')
        .map((button) => button.getAttribute('aria-label') ?? 'classic')

    lobby.update({ mode: 'online-lobby', onlinePage: 'browser' })
    installScreenComponents().refresh()

    expect(closeControls()).toHaveLength(1)

    const [close] = closeControls()

    expect(headerButtons()).toContain(closeLabel)

    await player.user.click(close)

    expect(command).toHaveBeenCalledExactlyOnceWith(0)

    command.mockClear()

    lobby.update({
      mode: 'online-lobby',
      onlinePage: 'create',
      onlineCreating: true,
    })

    expect(close.disabled).toBe(true)

    await player.user.click(close)

    expect(command).not.toHaveBeenCalled()

    lobby.update({
      mode: 'online-lobby',
      onlinePage: 'match',
      onlineHost: true,
    })
    await player.press(inviteLabel)

    expect(headerButtons()).toEqual([])
    expect(closeControls()).toHaveLength(0)

    await player.press(returnLabel)
    installScreenComponents().refresh()

    expect(closeControls()).toHaveLength(1)
    expect(headerButtons()).toContain(closeLabel)
    expect(command).not.toHaveBeenCalled()
  },
)

it('handles browser, room preview, WASM room actions and classic view toggle in EN and FR', async () => {
  vi.useFakeTimers()

  const { root, player, lobby, command, refresh, roomAction, malloc, free } =
    setupOnlineLobby('en')

  lobby.update({ mode: 'map' })

  expect(lobby.active).toBe(false)
  expect(roomPanel()).toBeNull()

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'browser',
    onlineAccount: 'HeroOne',
    onlineInvites: [
      { id: 'inv-1', host: 'Alice', name: '', size: 1, limit: 2 },
    ],
    onlineRooms: [
      { id: 'pub-1', host: 'Bob', name: 'Arena & <1>', size: 2, limit: 4 },
    ],
  })

  expect(lobby.active).toBe(true)

  const panel = roomPanel()

  await player.press('Invitation from Alice · New game · 1/2')

  expect(roomAction).toHaveBeenCalledWith(0, 16, 5)
  expect(free).toHaveBeenCalledWith(16)

  await player.user.click(heading('Public rooms'))

  malloc.mockReturnValueOnce(0)

  const publicRoom = 'Bob · Arena & <1> · 2/4'

  await player.press(publicRoom)

  expect(roomAction).toHaveBeenCalledTimes(1)

  const savedAction = window.Module._vcmiOnlineRoomAction

  window.Module._vcmiOnlineRoomAction = null
  await player.press(publicRoom)
  window.Module._vcmiOnlineRoomAction = savedAction

  const create = player.button('Create game')

  await player.choose(roomPanel(), 'Classic view')

  expect(lobby.classic).toBe(true)
  expect(refresh).toHaveBeenCalledExactlyOnceWith()
  expect(roomPanel()).toBeNull()
  expect(root.hasAttribute('data-mobile-online')).toBe(false)

  await player.user.click(create)

  expect(command).not.toHaveBeenCalled()

  lobby.show()

  expect(lobby.classic).toBe(false)
  expect(roomPanel()).toBe(panel)

  await player.press('Close')
  await player.press('Create game')

  expect(command).toHaveBeenCalledWith(0)
  expect(command).toHaveBeenCalledWith(81)

  localeSession.language = 'fr'
  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'browser',
  })

  expect(screen.getByText('Aucun salon public disponible.')).toBeTruthy()

  lobby.update({ mode: 'online-lobby' })

  expect(lobby.active).toBe(false)

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'browser',
    onlineRooms: [{ id: 'no-host', host: undefined, size: 1, limit: 2 }],
  })

  const duelPreview = {
    mode: 'online-lobby',
    onlinePage: 'preview',
    onlinePreview: { host: 'Alice', name: 'Duel', size: 1, limit: 2 },
  }

  lobby.update(duelPreview)
  await player.press('Rejoindre')

  expect(command).toHaveBeenCalledWith(83)
  expect(player.button('Connexion…').disabled).toBe(true)

  vi.advanceTimersByTime(6100)
  lobby.update(duelPreview)

  expect(player.button('Rejoindre').disabled).toBe(false)

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'preview',
    onlinePreview: null,
    onlineJoinError: 'Room full',
  })

  expect(player.button('Rejoindre').disabled).toBe(true)
})

it('configures create-room options, handles busy states and sends invite searches', async () => {
  vi.useFakeTimers()

  const { player, lobby, command, roomAction } = setupOnlineLobby('en')

  lobby.update({ mode: 'online-lobby', onlinePage: 'create' })
  await player.press('4')
  await player.press('Public')
  await player.press('Private')
  await player.press('Load game')
  await player.press('New game')
  await player.press('Create room')

  expect(command).toHaveBeenCalledWith(82, 4, 1, 0)
  expect(player.button('Creating room…').disabled).toBe(true)

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'create',
    onlineCreating: true,
  })

  expect(screen.queryByText('Classic view')).toBeNull()
  expect(player.findButton('More actions')).toBeNull()

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'match',
    onlineHost: true,
    onlinePlayers: ['Self'],
    onlineInviteCandidates: [
      { id: 'u1', name: 'Self', invited: false },
      { id: 'u2', name: 'Charlie', invited: false },
      { id: 'u3', name: 'Dana', invited: true },
      { id: 'unknown', invited: false },
      { id: '', name: 'Bram', invited: false },
    ],
  })
  await player.press('Invite players')

  const search = searchField()

  await player.user.type(search, 'char')

  expect(screen.queryByText('No matching players online.')).toBeNull()
  expect(playerInvitations()).toEqual([['Charlie', false]])

  await player.press('Charlie')

  expect(roomAction).toHaveBeenCalledWith(1, 16, 2)
  expect(playerInvitations()).toEqual([['Charlie · Sending…', true]])

  const previousInvite = player.button('Charlie · Sending…')

  await player.user.clear(search)
  await player.user.type(search, 'zzz')

  expect(playerInvitations()).toEqual([])

  await player.user.click(previousInvite)

  expect(roomAction).toHaveBeenCalledTimes(1)
  expect(screen.getByText('No matching players online.')).toBeTruthy()

  await player.user.clear(search)

  expect(searchField()).toBe(search)
  expect(playerInvitations()).toContainEqual(['Charlie · Sending…', true])
  expect(playerInvitations()).toContainEqual(['Dana · Invited', true])
  expect(player.button('Bram').getAttribute('data-room-id')).toBeNull()

  await player.press('Back to room')

  expect(heading('Your room')).toBeTruthy()

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'match',
    onlineHost: true,
    onlinePlayers: ['Self'],
  })
  await player.press('Invite players')

  expect(screen.getByText('No matching players online.')).toBeTruthy()

  delete window.Module._vcmiOnlineRoomAction
  lobby.update({ mode: 'online-lobby', onlinePage: 'browser' })

  expect(lobby.active).toBe(false)
})
