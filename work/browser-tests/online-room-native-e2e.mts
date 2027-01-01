import assert from 'node:assert/strict'
import { createLocalLobby } from './local-lobby.mjs'
import { openLocalSite } from './local-site.mts'
import { actionsOf } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import type { Page, Locator } from 'playwright'

interface LocalLobby {
  accept: (socket: unknown) => void
  unknown: unknown[]
  relayedPackets: () => number
  heard: (type: string) => Promise<void>
}

interface GameState {
  mode?: string
  onlinePage?: string
  onlineAccount?: string
  onlineHost?: boolean
  onlineRoomLimit?: number
  selectedMap?: unknown
  onlinePlayerCount?: number
  onlineCheatsAllowed?: boolean
  onlineTurnMinutes?: number
  onlineGame?: boolean
  cheatsAllowed?: boolean
  currentPlayer?: string
}

interface Game {
  page: Page
  reach: (
    label: string,
    accepted: (state: GameState) => boolean | undefined,
  ) => Promise<GameState>
  state: () => GameState
  finish: () => void
  close: () => Promise<void>
}

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const portrait = { width: 390, height: 844 }
const publishedAddress = 'url: "wss://cloud.dos.zone:8443/vcmi-wss"'
const lobbyAddress = 'ws://local-lobby.test/lobby'
const hostName = 'HostPlayer'
const guestName = 'GuestPlayer'

const button: (scope: Page, name: string) => Locator = (scope, name) =>
  scope.getByRole('button', { name, exact: true })

const useLocalLobby: (lobby: LocalLobby) => (page?: Page) => Promise<void> =
  (lobby) => async (page) => {
    if (page === undefined) {
      throw new Error('Missing page')
    }

    await page.addInitScript(() => {
      window.goonkOnlineConfigured = true
    })
    await page.routeWebSocket(lobbyAddress, lobby.accept)
  }

function nameLocalLobby(published: string): string {
  assert(published.includes(publishedAddress), 'The page names its lobby')

  return published.replace(publishedAddress, `url: "${lobbyAddress}"`)
}

async function signIn(game: Game, name: string): Promise<void> {
  await game.page.getByRole('textbox', { name: 'Player name' }).fill(name)
  await button(game.page, 'Connect').tap()
}

async function openSignIn(game: Game): Promise<void> {
  const { page } = game
  await button(page, 'Multiplayer').tap()
  await button(page, 'Host device').tap()
  await game.reach('The sign in', ({ mode }) => mode === 'online-login')
}

const reachRooms: (game: Game, name: string) => Promise<GameState> = (
  game,
  name,
) =>
  game.reach(
    `The rooms of ${name}`,
    ({ onlinePage, onlineAccount }) =>
      onlinePage === 'browser' && onlineAccount === name,
  )

async function checkSignIn(host: Game, guest: Game): Promise<void> {
  await openSignIn(host)
  await signIn(host, hostName)
  await reachRooms(host, hostName)
  await openSignIn(guest)
  await signIn(guest, hostName)
  await guest.page.getByText('Account name already in use').waitFor()
  await signIn(guest, guestName)
  await reachRooms(guest, guestName)
  await guest.page.getByText('No public rooms available.').waitFor()
}

async function createRoom({ page, reach }: Game): Promise<void> {
  await button(page, 'Create game').tap()
  await button(page, 'Public').tap()
  await button(page, 'Create room').tap()
  await reach(
    'A room with a scenario',
    ({ onlinePage, onlineHost, onlineRoomLimit, selectedMap }) =>
      onlinePage === 'match' &&
      onlineHost &&
      onlineRoomLimit === 2 &&
      Boolean(selectedMap),
  )
}

async function joinRoom(host: Game, guest: Game): Promise<void> {
  const { page } = guest
  await page.getByRole('button', { name: new RegExp(`^${hostName} · `) }).tap()
  await page.getByText('Ready to join.').waitFor()
  await button(page, 'Join room').tap()
  for (const game of [host, guest])
    await game.reach(
      'Two players in the room',
      ({ onlinePage, onlinePlayerCount }) =>
        onlinePage === 'match' && onlinePlayerCount === 2,
    )
}

async function allowCheats(host: Game, guest: Game): Promise<void> {
  const choice = host.page.getByRole('checkbox', { name: 'Allow cheats' })
  for (const allowed of [true, false, true]) {
    await choice.setChecked(allowed)
    for (const game of [host, guest])
      await game.reach(
        'The cheat setting of the host',
        ({ onlineCheatsAllowed }) => onlineCheatsAllowed === allowed,
      )
  }
}

async function changeSettings(host: Game, guest: Game): Promise<void> {
  assert.equal(host.state().onlineTurnMinutes, 0, 'No timer at first')
  await host.page.getByRole('button', { name: /^Turn timer/ }).tap()
  for (const game of [host, guest])
    await game.reach(
      'The turn timer of the host',
      ({ onlineTurnMinutes }) => onlineTurnMinutes === 1,
    )

  await guest.page.getByText('Waiting for the host to start.').waitFor()
  assert.equal(guest.state().selectedMap, host.state().selectedMap)
}

async function startMatch(
  host: Game,
  guest: Game,
  lobby: LocalLobby,
): Promise<void> {
  await button(host.page, 'Start game').tap()
  await lobby.heard('gameStarted')
  const [first, second] = await Promise.all(
    [host, guest].map((game) =>
      game.reach(
        'The online adventure',
        ({ mode, onlineGame }) => mode === 'map' && onlineGame,
      ),
    ),
  )
  if (first === undefined) {
    throw new Error('Missing first adventure state')
  }

  if (second === undefined) {
    throw new Error('Missing second adventure state')
  }

  assert(first.cheatsAllowed && second.cheatsAllowed, 'Cheats stay allowed')
  assert.notEqual(first.currentPlayer, second.currentPlayer, 'Two seats')
  for (const { page } of [host, guest]) await actionsOf(page).waitFor()

  assert(lobby.relayedPackets() > 0, 'The match crosses the local lobby')
}

const lobby = createLocalLobby()
const site = await openLocalSite({ origin, rewritePage: nameLocalLobby })
const options = {
  viewport: portrait,
  changes: {},
  site: site.origin,
  prepare: useLocalLobby(lobby),
}
const games: Game[] = []
try {
  for (const kind of ['chromium', 'webkit'])
    games.push(await openNativeGame(kind, options))

  const [host, guest] = games
  if (host === undefined) {
    throw new Error('Missing host game')
  }

  if (guest === undefined) {
    throw new Error('Missing guest game')
  }

  await checkSignIn(host, guest)
  await createRoom(host)
  await joinRoom(host, guest)
  await allowCheats(host, guest)
  await changeSettings(host, guest)
  await startMatch(host, guest, lobby)
  assert.deepEqual(lobby.unknown, [], 'The lobby understands every message')
  for (const game of games) game.finish()

  console.log('PASS sign in, room, settings and online match in both browsers')
} finally {
  for (const game of games) await game.close()

  site.close()
}
