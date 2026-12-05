import { beforeEach, expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'

const hostedConfig = {
  endpoint: 'https://hosted.example.test',
  publicKey: 'AA',
}
const matchId = '12345678-4321-1234-9876-123456789012'

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

it('opens hosted games from the desktop menu only in the main menu', async () => {
  const menu = await mountGameMenu({ hostedConfig })
  menu.sendState({ mode: 'map', day: 1 })
  menu.emit('goonk-open-hosted-match')
  expect(menu.dialog().open).toBe(false)
  menu.toggle().click()
  expect(menu.action('hosted-match')).toBeNull()
  menu.sendState({ mode: 'menu' })
  const hostedEntry = menu.action('hosted-match')
  expect(hostedEntry.hidden).toBe(false)
  menu.sendState({ mode: 'menu' })
  expect(menu.action('hosted-match')).toBe(hostedEntry)
  hostedEntry.click()
  expect(menu.action('hosted-match')).toBeNull()
  expect(menu.dialog().dataset.page).toBe('hosted-match')
  expect(menu.dialog().querySelector('#hosted-join-panel')).not.toBeNull()
  menu.dialog().querySelector('[aria-controls="hosted-join-panel"]').click()
  expect(menu.dialog().querySelector('#hosted-join-panel').hidden).toBe(false)
  menu.dialog().querySelector('footer [data-menu="back"]').click()
  expect(menu.dialog().querySelector('#hosted-join-panel').hidden).toBe(true)
  menu.dialog().querySelector('footer [data-menu="back"]').click()
  expect(menu.dialog().dataset.page).toBe('home')
  expect(menu.dialog().querySelector('#hosted-join-panel')).toBeNull()
  expect(menu.action('hosted-match').hidden).toBe(false)
  menu.action('close').click()
  await vi.waitFor(() => expect(menu.action('hosted-match')).toBeNull())
  menu.toggle().click()
  expect(
    menu.dialog().querySelectorAll('[data-menu="hosted-match"]'),
  ).toHaveLength(1)
})

it('handles the hosted-match deep link once the engine and main menu are ready', async () => {
  const joinMatch = vi.fn()
  const menu = await mountGameMenu({
    mobile: true,
    hostedConfig,
    requestedMatch: matchId,
    engine: { _vcmiJoinHostedMatch: joinMatch },
  })
  menu.sendState({ mode: 'map', day: 1 })
  expect(menu.dialog().open).toBe(false)
  menu.sendState({ mode: 'menu' })
  expect(menu.dialog().open).toBe(true)
  expect(menu.dialog().dataset.page).toBe('hosted-match')
  expect(menu.dialog().querySelector('#hosted-join-panel').hidden).toBe(false)
  expect(joinMatch).not.toHaveBeenCalled()
  menu.action('close').click()
  await Promise.resolve()
  expect(menu.dialog().querySelector('#hosted-join-panel')).toBeNull()
  menu.sendState({ mode: 'menu' })
  expect(menu.dialog().open).toBe(false)
  menu.toggle().click()
  expect(menu.action('hosted-match')).toBeNull()
  menu.emit('goonk-open-hosted-match')
  expect(menu.dialog().dataset.page).toBe('hosted-match')
  menu.dialog().querySelector('footer [data-menu="back"]').click()
  expect(menu.dialog().open).toBe(false)
})

it('closes the hosted menu only after the engine confirms entry into the match', async () => {
  const socketEvents = new Map()
  const websocket = {
    url: 'wss://initial.example.test/',
    subprotocol: 'binary',
    on: (eventName, listener) => socketEvents.set(eventName, listener),
  }
  const joinMatch = vi.fn()
  const menu = await mountGameMenu({
    hostedConfig,
    engine: { websocket, _vcmiJoinHostedMatch: joinMatch },
  })
  const ticket = '0000-0000-0000'
  fetch.mockResolvedValueOnce(Response.json({ matchId, playable: true }))
  menu.sendState({ mode: 'menu', sessionState: 0 })
  menu.emit('goonk-open-hosted-match')
  const dialog = menu.dialog()
  dialog.querySelector('[aria-controls="hosted-join-panel"]').click()
  const input = dialog.querySelector('[data-hosted-seat-code]')
  input.value = ticket
  input.dispatchEvent(new Event('input', { bubbles: true }))
  dialog.querySelector('[data-hosted-play]').click()

  await vi.waitFor(() => expect(joinMatch).toHaveBeenCalledOnce())
  expect(websocket.url).toBe('wss://hosted.example.test/hosted/game/' + matchId)
  expect(dialog.open).toBe(true)
  socketEvents.get('open')()
  menu.sendState({ mode: 'menu', sessionState: 5 })
  expect(dialog.open).toBe(true)
  menu.sendState({ mode: 'map', sessionState: 6, onlineGame: true })
  await vi.waitFor(() => expect(dialog.open).toBe(false))
  expect(websocket.url).toBe('wss://initial.example.test/')
  expect(websocket.subprotocol).toBe('binary')
  expect(new URLSearchParams(location.search).get('match')).toBe(matchId)
})

it('ignores a completed access check after the player closes the hosted menu', async () => {
  const joinMatch = vi.fn()
  const menu = await mountGameMenu({
    hostedConfig,
    engine: { _vcmiJoinHostedMatch: joinMatch },
  })
  const accessCheck = Promise.withResolvers()
  fetch.mockClear().mockReturnValueOnce(accessCheck.promise)
  menu.sendState({ mode: 'menu', sessionState: 0 })
  menu.emit('goonk-open-hosted-match')
  const dialog = menu.dialog()
  dialog.querySelector('[aria-controls="hosted-join-panel"]').click()
  expect(dialog.querySelector('.hosted-match-loading')).toBeNull()
  const input = dialog.querySelector('[data-hosted-seat-code]')
  input.value = '0000-0000-0000'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  dialog.querySelector('[data-hosted-play]').click()
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
  const loader = dialog.querySelector('.hosted-match-loading')
  expect(loader.textContent).toBe('Checking access…')

  menu.action('close').click()
  await vi.waitFor(() => expect(input.isConnected).toBe(false))
  expect(loader.isConnected).toBe(false)
  const reply = Response.json({ matchId, playable: true })
  const readReply = vi.spyOn(reply, 'json')
  accessCheck.resolve(reply)
  await vi.waitFor(() => expect(readReply).toHaveBeenCalledOnce())

  expect(dialog.open).toBe(false)
  expect(joinMatch).not.toHaveBeenCalled()
  expect(new URLSearchParams(location.search).has('match')).toBe(false)
  expect(localStorage.getItem('heroes-goonk.hosted-seat')).toBeNull()
})

it('lets MUI open and close the saved game personal code in the game menu', async () => {
  const menu = await mountGameMenu({ hostedConfig })
  localStorage.setItem(
    'heroes-goonk.hosted-seat',
    JSON.stringify([
      {
        endpoint: hostedConfig.endpoint,
        matchId,
        token: 'A'.repeat(43),
        name: 'Saved game',
      },
    ]),
  )
  fetch.mockImplementation(async () =>
    Response.json({ matchId, alertsEnabled: false }),
  )
  menu.sendState({ mode: 'menu' })
  menu.emit('goonk-open-hosted-match')
  const dialog = menu.dialog()
  const library = [...dialog.querySelectorAll('button')].find(
    (button) => button.textContent === 'My games (1)',
  )
  library.click()
  dialog.querySelector(`[data-saved-id="${matchId}"]`).click()

  const summary = dialog.querySelector(
    '.hosted-game-options [data-ui-accordion-summary]',
  )
  expect(summary.getAttribute('aria-expanded')).toBe('false')
  summary.click()
  expect(summary.getAttribute('aria-expanded')).toBe('true')
  expect(
    dialog
      .querySelector('.hosted-personal-code button')
      .textContent.toLowerCase(),
  ).toContain('copy')
  summary.click()
  expect(summary.getAttribute('aria-expanded')).toBe('false')
})

it.each([
  [
    'en',
    'Notifications enabled.',
    'Notifications off. Check browser permissions if needed.',
  ],
  [
    'fr',
    'Notifications activées.',
    'Notifications désactivées. Vérifie l’autorisation du navigateur si nécessaire.',
  ],
])(
  'requests consent to turn notifications and persists the preference in %s',
  async (language, enabledMessage, disabledMessage) => {
    const notification = {
      permission: 'default',
      requestPermission: vi.fn(async () => {
        notification.permission = 'granted'
        return 'granted'
      }),
    }
    vi.stubGlobal('Notification', notification)
    vi.stubGlobal('navigator', {
      userAgent: navigator.userAgent,
      serviceWorker: {},
    })
    const menu = await mountGameMenu({ language })
    menu.toggle().click()
    menu.action('settings').click()
    const notifications = menu.action('turn-notifications')
    expect(notifications.disabled).toBe(false)
    notifications.click()
    await vi.waitFor(() =>
      expect(notifications.getAttribute('aria-checked')).toBe('true'),
    )
    expect(notification.requestPermission).toHaveBeenCalledOnce()
    expect(localStorage.getItem('heroes-goonk.turn-notifications')).toBe('true')
    expect(menu.dialog().querySelector('.game-menu-status').textContent).toBe(
      enabledMessage,
    )
    notifications.click()
    await vi.waitFor(() =>
      expect(notifications.getAttribute('aria-checked')).toBe('false'),
    )
    expect(localStorage.getItem('heroes-goonk.turn-notifications')).toBe(
      'false',
    )
    expect(menu.dialog().querySelector('.game-menu-status').textContent).toBe(
      disabledMessage,
    )
  },
)
