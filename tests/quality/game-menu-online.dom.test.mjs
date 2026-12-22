import { beforeEach, expect, it, vi } from 'vitest'
import { mountGameMenu } from './game-menu-fixtures.mjs'
import { menuPlayer } from './game-menu-player-fixtures.mjs'

const hostedConfig = {
  endpoint: 'https://hosted.example.test',
  publicKey: 'AA',
}
const joinPage = 'Join with a code'
const codeField = (player) =>
  player.inDialog().queryByLabelText(/(?:Invitation|personal|resume) code$/u)
const joinWith = async (player, ticket) => {
  await player.press(joinPage)
  await player.user.click(codeField(player))
  await player.user.paste(ticket)
  await player.press(/^(?:Join game|Join match|Resume my seat)$/u)
}
const matchId = '12345678-4321-1234-9876-123456789012'

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

it('opens hosted games from the desktop menu only in the main menu', async () => {
  const menu = await mountGameMenu({ hostedConfig })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'map', day: 1 })
  menu.emit('goonk-open-hosted-match')
  expect(menu.dialog().open).toBe(false)
  await player.open()
  expect(player.find('hosted-match')).toBeNull()
  menu.sendState({ mode: 'menu' })
  const hostedEntry = player.find('hosted-match')
  expect(hostedEntry.hidden).toBe(false)
  menu.sendState({ mode: 'menu' })
  expect(player.find('hosted-match')).toBe(hostedEntry)
  await player.user.click(hostedEntry)
  expect(player.find('hosted-match')).toBeNull()
  expect(menu.dialog().dataset.page).toBe('hosted-match')
  expect(codeField(player)).toBeNull()
  await player.press(joinPage)
  expect(codeField(player)).toBeTruthy()
  await player.press('back')
  expect(codeField(player)).toBeNull()
  await player.press('back')
  expect(menu.dialog().dataset.page).toBe('home')
  expect(codeField(player)).toBeNull()
  expect(player.find('hosted-match').hidden).toBe(false)
  await player.press('close')
  await vi.waitFor(() => expect(player.find('hosted-match')).toBeNull())
  await player.open()
  expect(player.find('hosted-match')).toBeTruthy()
})

it('handles the hosted-match deep link once the engine and main menu are ready', async () => {
  const joinMatch = vi.fn()
  const menu = await mountGameMenu({
    mobile: true,
    hostedConfig,
    requestedMatch: matchId,
    engine: { _vcmiJoinHostedMatch: joinMatch },
  })
  const player = menuPlayer(menu)
  menu.sendState({ mode: 'map', day: 1 })
  expect(menu.dialog().open).toBe(false)
  menu.sendState({ mode: 'menu' })
  expect(menu.dialog().open).toBe(true)
  expect(menu.dialog().dataset.page).toBe('hosted-match')
  expect(codeField(player)).toBeTruthy()
  expect(joinMatch).not.toHaveBeenCalled()
  await player.press('close')
  await Promise.resolve()
  expect(codeField(player)).toBeNull()
  menu.sendState({ mode: 'menu' })
  expect(menu.dialog().open).toBe(false)
  await player.open()
  expect(player.find('hosted-match')).toBeNull()
  menu.emit('goonk-open-hosted-match')
  expect(menu.dialog().dataset.page).toBe('hosted-match')
  await player.press('back')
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
  const player = menuPlayer(menu)
  const ticket = '0000-0000-0000'
  fetch.mockResolvedValueOnce(Response.json({ matchId, playable: true }))
  menu.sendState({ mode: 'menu', sessionState: 0 })
  menu.emit('goonk-open-hosted-match')
  const dialog = menu.dialog()
  await joinWith(player, ticket)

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
  const player = menuPlayer(menu)
  const accessCheck = Promise.withResolvers()
  fetch.mockClear().mockReturnValueOnce(accessCheck.promise)
  menu.sendState({ mode: 'menu', sessionState: 0 })
  menu.emit('goonk-open-hosted-match')
  const dialog = menu.dialog()
  expect(player.inDialog().queryByText('Checking access…')).toBeNull()
  await joinWith(player, '0000-0000-0000')
  const input = codeField(player)
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
  const loader = player.inDialog().getByText('Checking access…')

  await player.press('close')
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
  const player = menuPlayer(menu)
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
  await player.press('My games (1)')
  await player.press(/Saved game/u)

  const summary = player.find('Personal code and alerts')
  expect(summary.getAttribute('aria-expanded')).toBe('false')
  await player.user.click(summary)
  expect(summary.getAttribute('aria-expanded')).toBe('true')
  expect(player.find(/copy/iu)).toBeTruthy()
  await player.user.click(summary)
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
    const player = menuPlayer(menu)
    await player.open()
    await player.press('settings')
    const notifications = player.inDialog().getByRole('switch', {
      name: /^(?:Enable notifications|Activer les notifications)$/u,
    })
    expect(notifications.disabled).toBe(false)
    await player.user.click(notifications)
    await vi.waitFor(() =>
      expect(notifications.getAttribute('aria-checked')).toBe('true'),
    )
    expect(notification.requestPermission).toHaveBeenCalledOnce()
    expect(localStorage.getItem('heroes-goonk.turn-notifications')).toBe('true')
    expect(player.status()).toBe(enabledMessage)
    await player.user.click(notifications)
    await vi.waitFor(() =>
      expect(notifications.getAttribute('aria-checked')).toBe('false'),
    )
    expect(localStorage.getItem('heroes-goonk.turn-notifications')).toBe(
      'false',
    )
    expect(player.status()).toBe(disabledMessage)
  },
)
