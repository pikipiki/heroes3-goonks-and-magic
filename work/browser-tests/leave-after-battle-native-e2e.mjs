import assert from 'node:assert/strict'
import { createMatch } from './hosted-match-steps.mjs'
import {
  fightQuickly,
  openQuickBattles,
  result,
  startLocalGame,
} from './quick-battle-steps.mjs'

const kind = process.env.TEST_BROWSER || 'chromium'
const returnToMenu = 71

async function leaveAfterBattle(game) {
  await fightQuickly(game)
  await result(game)
    .getByRole('button', { name: /Confirm$/u })
    .tap()
  await game.reach('The map', ({ mode }) => mode === 'map')
  await game.command(returnToMenu)
  await game.reach('The main menu', ({ mode }) => mode === 'menu')
}

const { game, host, close } = await openQuickBattles(kind)
const loads = []
try {
  game.page.on('load', () => loads.push(game.page.url()))
  await createMatch(game, host)
  await leaveAfterBattle(game)
  await startLocalGame(game)
  await leaveAfterBattle(game)
  await startLocalGame(game)
  await fightQuickly(game)
  assert.deepEqual(loads, [], 'The page never reloads')
  assert.deepEqual(host.failures, [], 'No refused request')
  game.finish()
  console.log('PASS', kind, 'an adventure starts after leaving a battle')
} finally {
  await close()
}
