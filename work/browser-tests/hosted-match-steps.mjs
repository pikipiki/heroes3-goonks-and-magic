import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

export const tablet = { width: 768, height: 1024 }
const alertsKeyLength = 87
const catalogueLimit = 60_000
export const button = (scope, name) =>
  scope.getByRole('button', { name, exact: true })

export const useLocalHost = (host) => async (page) => {
  await page.addInitScript(
    ([path, publicKey]) => {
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

export async function openHostedMatches({ page }) {
  await button(page, 'Multiplayer').tap()
  await button(page, 'Dedicated server').tap()
}

export const reachMatch = (game, label) =>
  game.reach(label, ({ mode, onlineGame }) => mode === 'map' && onlineGame)

export const seatOf = ({ currentPlayer, day, resources, heroName }) => ({
  currentPlayer,
  day,
  resources,
  heroName,
})

const invitation = 'Share this code with your guests'
export async function createMatch(game, host, message = invitation) {
  const { page } = game
  await openHostedMatches(game)
  await button(page, 'Create new game').tap()
  await expect(button(page, 'Create match and get code')).toBeEnabled({
    timeout: catalogueLimit,
  })
  await button(page, 'Create match and get code').tap()
  await page.getByText(message).waitFor()
  assert.equal(
    await page.getByRole('textbox', { name: 'Invitation code' }).inputValue(),
    host.roomCode,
  )
  await button(page, 'Launch game').tap()
  return reachMatch(game, 'The match of the host')
}

export async function joinMatch(game, host) {
  const { page } = game
  await openHostedMatches(game)
  await button(page, 'Join with a code').tap()
  await page
    .getByRole('textbox', { name: 'Invitation code' })
    .fill(host.roomCode)
  await button(page, 'Join game').tap()
  return reachMatch(game, 'The match of the guest')
}
