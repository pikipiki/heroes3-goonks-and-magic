import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Locator, Page } from 'playwright-core'
import type {
  HostedFixtureGame,
  HostedFixtureHost,
  HostedFixtureSeat,
  HostedFixtureState,
} from './hosted-match-steps.types.mts'

export const tablet = { width: 768, height: 1024 }
const alertsKeyLength = 87
const catalogueLimit = 60_000
export const button = (scope: Locator | Page, name: string): Locator =>
  scope.getByRole('button', { name, exact: true })

export const useLocalHost =
  (host: HostedFixtureHost): ((page?: Page) => Promise<void>) =>
  async (page) => {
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

export async function openHostedMatches({
  page,
}: Pick<HostedFixtureGame, 'page'>): Promise<void> {
  await button(page, 'Multiplayer').tap()
  await button(page, 'Dedicated server').tap()
}

export const reachMatch = (
  game: HostedFixtureGame,
  label: string,
): Promise<HostedFixtureState> =>
  game.reach(label, ({ mode, onlineGame }) => mode === 'map' && onlineGame)

export const seatOf = ({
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

export async function createMatch(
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

export async function joinMatch(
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
