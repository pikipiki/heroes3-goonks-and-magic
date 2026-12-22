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
  const lobby = createOnlineLobby(root, command, refresh)
  expect(root.querySelector('.online-lobby')).toBeNull()
  lobby.update({ mode: 'online-lobby', onlinePage: 'browser' })
  const panel = root.querySelector('.online-lobby')
  return { root, panel, lobby, command, refresh, roomAction, malloc, free }
}

it.each([
  ['en', 'Close'],
  ['fr', 'Fermer'],
])(
  'renders one working online lobby close control in %s',
  (language, closeLabel) => {
    const { panel, lobby, command } = setupOnlineLobby(language)

    lobby.update({ mode: 'online-lobby', onlinePage: 'browser' })
    installScreenComponents().refresh()
    const close = panel.querySelector('header [data-room-action="back"]')
    expect(panel.querySelectorAll('[data-room-action="back"]')).toHaveLength(1)
    expect(close?.getAttribute('aria-label')).toBe(closeLabel)
    close.click()
    expect(command).toHaveBeenCalledExactlyOnceWith(0)
    command.mockClear()

    lobby.update({
      mode: 'online-lobby',
      onlinePage: 'create',
      onlineCreating: true,
    })
    expect(close.disabled).toBe(true)
    close.click()
    expect(command).not.toHaveBeenCalled()

    lobby.update({
      mode: 'online-lobby',
      onlinePage: 'match',
      onlineHost: true,
    })
    panel.querySelector('[data-room-action="invite"]').click()
    expect(panel.querySelector('[data-room-action="back"]')).toBeNull()
    expect(panel.querySelector('[data-ui-header-close]')).toBeNull()
    panel.querySelector('[data-room-action="room"]').click()
    installScreenComponents().refresh()
    expect(
      panel.querySelectorAll('header [data-room-action="back"]'),
    ).toHaveLength(1)
    expect(command).not.toHaveBeenCalled()
  },
)

it('handles browser, room preview, WASM room actions and classic view toggle in EN and FR', () => {
  vi.useFakeTimers()
  const { root, panel, lobby, command, refresh, roomAction, malloc, free } =
    setupOnlineLobby('en')

  lobby.update({ mode: 'map' })
  expect(lobby.active).toBe(false)
  expect(root.querySelector('.online-lobby')).toBeNull()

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
  panel.querySelector('[data-room-id="inv-1"]').click()
  expect(roomAction).toHaveBeenCalledWith(0, 16, 5)
  expect(free).toHaveBeenCalledWith(16)
  panel.click()

  malloc.mockReturnValueOnce(0)
  panel.querySelector('[data-room-id="pub-1"]').click()
  expect(roomAction).toHaveBeenCalledTimes(1)
  const savedAction = window.Module._vcmiOnlineRoomAction
  window.Module._vcmiOnlineRoomAction = null
  panel.querySelector('[data-room-id="pub-1"]').click()
  window.Module._vcmiOnlineRoomAction = savedAction

  const create = panel.querySelector('[data-room-action="create"]')
  panel.querySelector('[data-room-action="classic"]').click()
  expect(lobby.classic).toBe(true)
  expect(refresh).toHaveBeenCalledExactlyOnceWith()
  expect(root.querySelector('.online-lobby')).toBeNull()
  expect(root.hasAttribute('data-mobile-online')).toBe(false)
  create.click()
  expect(command).not.toHaveBeenCalled()
  lobby.show()
  expect(lobby.classic).toBe(false)
  expect(root.querySelector('.online-lobby')).toBe(panel)

  panel.querySelector('[data-room-action="back"]').click()
  panel.querySelector('[data-room-action="create"]').click()
  expect(command).toHaveBeenCalledWith(0)
  expect(command).toHaveBeenCalledWith(81)

  localeSession.language = 'fr'
  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'browser',
  })
  expect(panel.textContent).toContain('Aucun salon public disponible.')
  lobby.update({ mode: 'online-lobby' })
  expect(lobby.active).toBe(false)
  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'browser',
    onlineRooms: [{ id: 'no-host', host: undefined, size: 1, limit: 2 }],
  })

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'preview',
    onlinePreview: { host: 'Alice', name: 'Duel', size: 1, limit: 2 },
  })
  panel.querySelector('[data-room-action="join"]').click()
  expect(command).toHaveBeenCalledWith(83)
  vi.advanceTimersByTime(6100)
  expect(panel.querySelector('[data-room-action="join"]').disabled).toBe(false)

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'preview',
    onlinePreview: null,
    onlineJoinError: 'Room full',
  })
  expect(panel.querySelector('[data-room-action="join"]').disabled).toBe(true)
})

it('configures create-room options, handles busy states and sends invite searches', () => {
  vi.useFakeTimers()
  const { panel, lobby, command, roomAction } = setupOnlineLobby('en')

  lobby.update({ mode: 'online-lobby', onlinePage: 'create' })
  panel.querySelector('[data-room-action="limit"][data-room-id="4"]').click()
  panel.querySelector('[data-room-action="public"]').click()
  panel.querySelector('[data-room-action="private"]').click()
  panel.querySelector('[data-room-action="load"]').click()
  panel.querySelector('[data-room-action="new"]').click()
  panel.querySelector('[data-room-action="confirm-room"]').click()
  expect(command).toHaveBeenCalledWith(82, 4, 1, 0)
  expect(
    panel.querySelector('[data-room-action="confirm-room"]').disabled,
  ).toBe(true)

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'create',
    onlineCreating: true,
  })
  expect(panel.querySelector('[data-room-action="classic"]')).toBeNull()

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
    ],
  })
  panel.querySelector('[data-room-action="invite"]').click()
  const search = panel.querySelector('[data-online-player-search]')
  search.value = 'char'
  search.dispatchEvent(new Event('input', { bubbles: true }))
  expect(panel.querySelector('[data-no-players]')).toBeNull()
  expect(panel.querySelector('[data-room-id="u3"]')).toBeNull()
  expect(panel.querySelector('[data-room-id="unknown"]')).toBeNull()
  panel.querySelector('[data-room-id="u2"]').click()
  expect(roomAction).toHaveBeenCalledWith(1, 16, 2)
  expect(panel.querySelector('[data-room-id="u2"]').disabled).toBe(true)
  const previousInvite = panel.querySelector('[data-room-id="u2"]')
  search.value = 'zzz'
  search.dispatchEvent(new Event('input', { bubbles: true }))
  expect(panel.querySelector('[data-room-id="u2"]')).toBeNull()
  previousInvite.click()
  expect(roomAction).toHaveBeenCalledTimes(1)
  expect(panel.querySelector('[data-no-players]').textContent).toBe(
    'No matching players online.',
  )
  search.value = ''
  search.dispatchEvent(new Event('input', { bubbles: true }))
  expect(panel.querySelector('[data-online-player-search]')).toBe(search)
  expect(panel.querySelector('[data-room-id="u2"]').disabled).toBe(true)
  expect(panel.querySelector('[data-room-id="u3"]').disabled).toBe(true)
  panel.querySelector('[data-room-action="room"]').click()
  expect(panel.dataset.onlineView).toBe('match')

  lobby.update({
    mode: 'online-lobby',
    onlinePage: 'match',
    onlineHost: true,
    onlinePlayers: ['Self'],
  })
  panel.querySelector('[data-room-action="invite"]').click()
  expect(panel.querySelector('[data-no-players]').textContent).toBe(
    'No matching players online.',
  )

  delete window.Module._vcmiOnlineRoomAction
  lobby.update({ mode: 'online-lobby', onlinePage: 'browser' })
  expect(lobby.active).toBe(false)
})
