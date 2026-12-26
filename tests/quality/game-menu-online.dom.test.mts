import { screen, waitFor } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { createHostedMatchPage } from '../../generated/web/menu-hosted-match.mjs'
import { announceGameEvent } from './browser-signal-fixtures.mjs'
import {
  HOSTED_GAMES,
  mountGameMenu,
  openMenuPage,
  press,
} from './game-menu-fixtures.mts'
import { setupUser } from './mobile-user-fixtures.mjs'

const HOSTED_PAGE = 'Multiplayer on a dedicated server'
const JOIN_PAGE = 'Join with a code'
const CODE_FIELD = /(?:Invitation|personal|resume) code$/u
const MATCH = '12345678-4321-1234-9876-123456789012'
const MAIN_MENU = { mode: 'menu', sessionState: 0 }

async function joinWith(ticket: string): Promise<void> {
  const user = setupUser()

  await press(JOIN_PAGE)
  await user.click(await screen.findByLabelText(CODE_FIELD))
  await user.paste(ticket)
  await press(/^(?:Join game|Join match|Resume my seat)$/u)
}

it('offers hosted games in the main menu of a computer only', async () => {
  const menu = mountGameMenu({ hosted: HOSTED_GAMES })

  menu.observe({ mode: 'map', day: 1 })
  menu.openHostedMatch()
  await openMenuPage()

  expect(screen.queryByRole('button', { name: HOSTED_PAGE })).toBeNull()

  menu.observe(MAIN_MENU)

  const entry = await screen.findByRole('button', { name: HOSTED_PAGE })

  menu.observe(MAIN_MENU)

  expect(screen.getByRole('button', { name: HOSTED_PAGE })).toBe(entry)

  await press(HOSTED_PAGE)
  await press(JOIN_PAGE)

  const input = screen.getByLabelText<HTMLInputElement>(CODE_FIELD)
  const user = setupUser()

  await user.click(input)
  await user.paste('ABCD')

  expect(input.value).toBe('ABCD')

  await press('Back')

  expect(screen.queryByLabelText(CODE_FIELD)).toBeNull()

  await press(JOIN_PAGE)

  expect(screen.getByLabelText(CODE_FIELD)).toBe(input)
  expect(input.value).toBe('')

  await press('Back')
  await press('Back')

  expect(await screen.findByRole('button', { name: HOSTED_PAGE })).toBeTruthy()
  expect(screen.queryByRole('button', { name: JOIN_PAGE })).toBeNull()

  await press('Settings')
  await press('Back')
  await press(HOSTED_PAGE)

  expect(await screen.findByRole('button', { name: JOIN_PAGE })).toBeTruthy()
})

it('opens an invitation link once the engine and the main menu are ready', async () => {
  const joinMatch = vi.fn()
  const menu = mountGameMenu({
    mobile: true,
    hosted: HOSTED_GAMES,
    requestedMatch: MATCH,
    engine: { _vcmiJoinHostedMatch: joinMatch },
  })

  menu.observe({ mode: 'map', day: 1 })

  expect(screen.queryByRole('dialog')).toBeNull()

  menu.observe(MAIN_MENU)

  expect(await screen.findByLabelText(CODE_FIELD)).toBeTruthy()
  expect(joinMatch).not.toHaveBeenCalled()

  await press('Close')

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  menu.observe(MAIN_MENU)
  await openMenuPage()

  expect(screen.queryByRole('button', { name: HOSTED_PAGE })).toBeNull()

  menu.openHostedMatch()

  expect(await screen.findByRole('button', { name: JOIN_PAGE })).toBeTruthy()

  await press('Back')

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

it('closes only after the engine confirms the entry into the match', async () => {
  const socketEvents = new Map<string, () => void>()
  const joinMatch = vi.fn()

  function listenToSocket(name: string, listener: () => void): void {
    socketEvents.set(name, listener)
  }

  const websocket = {
    url: 'wss://initial.example.test/',
    subprotocol: 'binary',
    on: listenToSocket,
  }
  const menu = mountGameMenu({
    hosted: HOSTED_GAMES,
    engine: { websocket, _vcmiJoinHostedMatch: joinMatch },
  })

  menu.observe(MAIN_MENU)
  menu.openHostedMatch()
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({ matchId: MATCH, playable: true }),
  )
  await joinWith('0000-0000-0000')

  await waitFor(() => expect(joinMatch).toHaveBeenCalledOnce())

  expect(websocket.url).toBe(`wss://hosted.example.test/hosted/game/${MATCH}`)

  socketEvents.get('open')?.()
  announceGameEvent('goonk-state', { mode: 'menu', sessionState: 5 })

  expect(screen.getByRole('dialog')).toBeTruthy()

  announceGameEvent('goonk-state', {
    mode: 'map',
    sessionState: 6,
    onlineGame: true,
  })

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  expect(websocket.url).toBe('wss://initial.example.test/')
  expect(new URLSearchParams(location.search).get('match')).toBe(MATCH)
})

it('ignores an access check that ends after the menu was closed', async () => {
  const joinMatch = vi.fn()
  const access = Promise.withResolvers<Response>()
  const reply = Response.json({ matchId: MATCH, playable: true })
  const readReply = vi.spyOn(reply, 'json')
  const menu = mountGameMenu({
    hosted: HOSTED_GAMES,
    engine: { _vcmiJoinHostedMatch: joinMatch },
  })

  menu.observe(MAIN_MENU)
  menu.openHostedMatch()
  vi.mocked(fetch).mockReturnValueOnce(access.promise)
  await joinWith('0000-0000-0000')

  expect(await screen.findByText('Checking access…')).toBeTruthy()

  await press('Close')
  access.resolve(reply)

  await waitFor(() => expect(readReply).toHaveBeenCalledOnce())
  await waitFor(() => expect(screen.queryByText('Checking access…')).toBeNull())

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(joinMatch).not.toHaveBeenCalled()
  expect(localStorage.getItem('heroes-goonk.hosted-seat')).toBeNull()
})

it('keeps the typed code when the engine sends a new state', async () => {
  const menu = mountGameMenu({
    hosted: HOSTED_GAMES,
    engine: { _vcmiJoinHostedMatch: vi.fn() },
  })

  menu.observe(MAIN_MENU)
  menu.openHostedMatch()
  await press(JOIN_PAGE)

  const field = await screen.findByLabelText<HTMLInputElement>(CODE_FIELD)

  await setupUser().type(field, '1234')
  menu.observe({ ...MAIN_MENU, day: 0 })
  menu.openHostedMatch()

  expect(screen.getByLabelText(CODE_FIELD)).toBe(field)
  expect(field.value).toContain('1234')
})

it('opens the personal code of a saved match and ignores presses on its texts', async () => {
  const menu = mountGameMenu({ hosted: HOSTED_GAMES })
  const user = setupUser()

  localStorage.setItem(
    'heroes-goonk.hosted-seat',
    JSON.stringify([
      {
        endpoint: HOSTED_GAMES.endpoint,
        matchId: MATCH,
        token: 'A'.repeat(43),
        name: 'Saved game',
      },
    ]),
  )
  vi.mocked(fetch).mockImplementation(async () =>
    Response.json({ matchId: MATCH, alertsEnabled: false }),
  )
  menu.observe(MAIN_MENU)
  menu.openHostedMatch()
  await press('My games (1)')
  await press(/Saved game/u)

  const summary = await screen.findByRole('button', {
    name: 'Personal code and alerts',
  })

  expect(summary.getAttribute('aria-expanded')).toBe('false')

  await user.click(summary)

  expect(summary.getAttribute('aria-expanded')).toBe('true')

  const copy = await screen.findByRole('button', { name: /copy/iu })

  await user.click(screen.getByRole('heading', { level: 2 }))

  expect(copy.isConnected).toBe(true)
})

it('leaves the hosted page empty without the address of its server', async () => {
  const menu = mountGameMenu({ hosted: {} })

  menu.observe(MAIN_MENU)
  await openMenuPage(HOSTED_PAGE)

  expect(screen.queryByRole('button', { name: JOIN_PAGE })).toBeNull()

  await press('Back')

  expect(await screen.findByRole('button', { name: HOSTED_PAGE })).toBeTruthy()
})

it('never opens the hosted games of a page that has just been left', async () => {
  const host = document.createElement('section')
  const hosted = createHostedMatchPage(vi.fn())

  vi.stubGlobal('goonkHostedAlerts', HOSTED_GAMES)
  hosted.mount(host)()
  await Promise.resolve()

  expect(host.childElementCount).toBe(0)
  expect(hosted.back()).toBe(false)
})
