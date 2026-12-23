import assert from 'node:assert/strict'
import { createLocalLobby } from './local-lobby.mjs'
import { openLocalSite } from './local-site.mjs'
import { actionsOf } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const portrait = { width: 390, height: 844 }
const publishedAddress = 'url: "wss://cloud.dos.zone:8443/vcmi-wss"'
const lobbyAddress = 'ws://local-lobby.test/lobby'
const hostName = 'HostPlayer'
const guestName = 'GuestPlayer'
const button = (scope, name) => scope.getByRole('button', { name, exact: true })

const useLocalLobby = (lobby) => async (page) => {
  await page.addInitScript(() => {
    window.goonkOnlineConfigured = true
  })
  await page.routeWebSocket(lobbyAddress, lobby.accept)
}

function nameLocalLobby(published) {
  assert(published.includes(publishedAddress), 'The page names its lobby')
  return published.replace(publishedAddress, `url: "${lobbyAddress}"`)
}

async function signIn(game, name) {
  await game.page.getByRole('textbox', { name: 'Player name' }).fill(name)
  await button(game.page, 'Connect').tap()
}

async function openSignIn(game) {
  const { page } = game
  await button(page, 'Multiplayer').tap()
  await button(page, 'Host device').tap()
  await game.reach('The sign in', ({ mode }) => mode === 'online-login')
}

const reachRooms = (game, name) =>
  game.reach(
    `The rooms of ${name}`,
    ({ onlinePage, onlineAccount }) =>
      onlinePage === 'browser' && onlineAccount === name,
  )

async function checkSignIn(host, guest) {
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

async function createRoom({ page, reach }) {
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

async function joinRoom(host, guest) {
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

async function allowCheats(host, guest) {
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

async function changeSettings(host, guest) {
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

async function startMatch(host, guest, lobby) {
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
const games = []
try {
  for (const kind of ['chromium', 'webkit'])
    games.push(await openNativeGame(kind, options))
  const [host, guest] = games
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
