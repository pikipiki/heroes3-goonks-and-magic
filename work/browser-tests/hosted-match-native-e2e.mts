import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mts'
import { action, actionsOf } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'

import type { Locator, Page } from 'playwright-core'
import type {
  CheckpointEngine,
  HostedFixtureGame,
  HostedFixtureHost,
  HostedFixtureState,
  HostedFixtureSeat,
  ResumableGame,
} from './hosted-match-steps.types.mts'

const program = process.env.GOONK_MATCH_SERVER
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const landscape = { width: 844, height: 390 }
const alertsKeyLength = 87
const catalogueLimit = 60_000
const restoredTurn = 'Restored hosted checkpoint for seat 1 on day 1'
const button = (scope: Locator | Page, name: string): Locator =>
  scope.getByRole('button', { name, exact: true })

const useLocalHost =
  (host: HostedFixtureHost) =>
  async (page?: Page): Promise<void> => {
    if (page === undefined) {
      throw new Error('Missing host page')
    }

    await page.addInitScript<readonly [string, string]>(
      ([path, publicKey]: readonly [string, string]): void => {
        const endpoint = new URL(path, location.origin).href
        Object.defineProperty(window, 'goonkHostedAlerts', {
          get: () => ({ endpoint, poolEndpoint: endpoint, publicKey }),
          set: () => {},
        })
      },
      [host.alertsPath, 'A'.repeat(alertsKeyLength)],
    )
    await page.routeWebSocket(/\/hosted\/game\//u, host.accept)
  }

async function openHostedMatches({ page }: HostedFixtureGame): Promise<void> {
  await button(page, 'Multiplayer').tap()
  await button(page, 'Dedicated server').tap()
}

const reachMatch = (
  game: HostedFixtureGame,
  label: string,
): Promise<HostedFixtureState> =>
  game.reach(label, ({ mode, onlineGame }) => mode === 'map' && onlineGame)

const seatOf = ({
  currentPlayer,
  day,
  resources,
  heroName,
}: HostedFixtureSeat): HostedFixtureSeat => ({
  currentPlayer,
  day,
  resources,
  heroName,
})

async function createMatch(
  game: HostedFixtureGame,
  host: HostedFixtureHost,
): Promise<HostedFixtureState> {
  const { page } = game
  await openHostedMatches(game)
  await button(page, 'Create new game').tap()
  await expect(button(page, 'Create match and get code')).toBeEnabled({
    timeout: catalogueLimit,
  })
  await button(page, 'Create match and get code').tap()
  await page.getByText('Share this code with your guests').waitFor()
  assert.equal(
    await page.getByRole('textbox', { name: 'Invitation code' }).inputValue(),
    host.roomCode,
  )
  await button(page, 'Launch game').tap()
  return reachMatch(game, 'The match of the host')
}

async function joinMatch(
  game: HostedFixtureGame,
  host: HostedFixtureHost,
): Promise<HostedFixtureState> {
  const { page } = game
  await openHostedMatches(game)
  await button(page, 'Join with a code').tap()
  await page
    .getByRole('textbox', { name: 'Invitation code' })
    .fill(host.roomCode)
  await button(page, 'Join game').tap()
  return reachMatch(game, 'The match of the guest')
}

async function leaveAndReopen(game: HostedFixtureGame): Promise<void> {
  await game.page.reload()
  await game.reach('The menu', ({ mode }) => mode === 'menu')
  await button(game.page, 'Resume match').waitFor()
}

async function resumeMatch(
  game: HostedFixtureGame,
  before: HostedFixtureState,
): Promise<void> {
  await button(game.page, 'Resume match').tap()
  const state = await reachMatch(game, 'The resumed match')
  assert.deepEqual(seatOf(state), seatOf(before), 'The seat comes back')
}

const engine: CheckpointEngine = openNativeMatchServer(program)
const host = openLocalMatchHost(engine)
const site = await openLocalSite({ origin, service: host.service })
const options = {
  viewport: landscape,
  changes: {},
  site: site.origin,
  prepare: useLocalHost(host),
}
const games: ResumableGame[] = []
try {
  for (const kind of ['chromium', 'webkit'])
    games.push(await openNativeGame(kind, options))
  const [creator, guest] = games
  if (creator === undefined) {
    throw new Error('Missing host')
  }

  if (guest === undefined) {
    throw new Error('Missing guest')
  }

  const first = await createMatch(creator, host)
  const second = await joinMatch(guest, host)
  assert.notEqual(first.currentPlayer, second.currentPlayer, 'Two seats')
  assert(first.turn && !second.turn, 'The creator plays first')
  await action(creator.page, 'End turn').tap()
  const waiting = await guest.reach('The turn of the guest', ({ turn }) => turn)
  assert(engine.saved(), 'The turn is saved')
  const left = creator.state()
  for (const game of games) await leaveAndReopen(game)
  await host.sleep()
  assert(!engine.running(), 'The match server is stopped')
  await resumeMatch(guest, waiting)
  assert(
    engine.journal.some((line) => line.includes(restoredTurn)),
    'The match server reads the saved turn',
  )
  await resumeMatch(creator, left)
  assert(guest.state().turn && !creator.state().turn, 'The turn is kept')
  await actionsOf(guest.page).waitFor()
  assert.deepEqual(host.failures, [], 'No refused request')
  for (const game of games) game.finish()
  console.log('PASS create, launch, join and resume a match in both browsers')
} finally {
  for (const game of games) await game.close()
  site.close()
  await host.close()
  engine.remove()
}
