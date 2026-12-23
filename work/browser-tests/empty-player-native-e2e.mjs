import assert from 'node:assert/strict'
import { action } from './native-battle-steps.mjs'
import { mapName, openNativeGame } from './native-game.mjs'
import { buildServicesMap, placeHero, troops } from './native-services-map.mjs'
import { localSeats, startForTwo, takeSeat } from './shared-device-steps.mjs'

const kind = process.env.TEST_BROWSER || 'chromium'
const portrait = { width: 390, height: 844 }
const hero = placeHero('christian', [7, 9], {
  owner: 'red',
  army: troops(['pikeman', 20]),
})
const map = buildServicesMap(mapName, [hero], [], localSeats, 'red')

const game = await openNativeGame(kind, { viewport: portrait, changes: {} })
const endTurn = () => action(game.page, 'End turn').tap()
async function confirm(text) {
  const message = game.page.getByRole('dialog', { name: 'Game message' })
  await message.getByText(text).waitFor()
  await message.getByRole('button', { name: /Confirm$/u }).tap()
}
try {
  const first = await startForTwo(game, map)
  await endTurn()
  const second = await takeSeat(game, first.currentPlayer)
  assert(!second.heroName, 'The second player owns nothing')
  await game.page.getByRole('main').tap()
  await endTurn()
  await confirm('banished from this land')
  await confirm('eliminated from the game')
  const again = await game.reach(
    'The first player again',
    ({ turn, currentPlayer }) => turn && currentPlayer === first.currentPlayer,
  )
  assert.equal(again.day, first.day + 1, 'The other player goes on')
  await confirm("Player 1's turn")
  game.finish()
  console.log('PASS', kind, 'a player without hero or town ends his turn')
} finally {
  await game.close()
}
