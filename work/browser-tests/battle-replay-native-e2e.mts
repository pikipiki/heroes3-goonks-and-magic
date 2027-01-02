import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import { button, createMatch, reachMatch } from './hosted-match-steps.mts'
import { actionsOf } from './native-battle-steps.mjs'
import {
  fightQuickly,
  isResult,
  onMap,
  openQuickBattles,
  result,
  startLocalGame,
} from './quick-battle-steps.mjs'

import type { QuickGame } from './quick-battle-steps.types.mts'

const kind = process.env.TEST_BROWSER || 'chromium'
const replayPlace = [221, 540, 1]

async function confirmResult(game: QuickGame): Promise<void> {
  await result(game)
    .getByRole('button', { name: /Confirm$/u })
    .tap()
  await game.reach('The map', onMap)
}

const attempts = {
  'the Escape key': ({ page }: QuickGame): Promise<void> =>
    page.keyboard.press('Escape'),
  'the cancel command': (game: QuickGame): Promise<void> =>
    game.command(orderCodes.cancel),
  'the native button': (game: QuickGame): Promise<void> =>
    game.prepare({ pointer: replayPlace }),
}

async function checkNoReplay(game: QuickGame): Promise<void> {
  assert.equal(game.state().onlineGame, true, 'The match is online')
  await fightQuickly(game)
  for (const [name, attempt] of Object.entries(attempts)) {
    await attempt(game)
    await game.settle()
    await game.settle()
    assert(isResult(game.state()), `${name} keeps the online result`)
  }

  await confirmResult(game)
}

async function winBattle(game: QuickGame): Promise<void> {
  while (game.state().mode === 'battle') {
    const turn = game.turns()
    await actionsOf(game.page)
      .getByRole('button', { name: /Defend$/u })
      .tap()
    await game.reach(
      'The next turn',
      ({ mode, canAct }) =>
        mode !== 'battle' || (canAct && game.turns() > turn),
    )
  }
}

async function checkReplay(
  game: QuickGame,
  name: keyof typeof attempts,
): Promise<void> {
  await fightQuickly(game)
  await attempts[name](game)
  await game.reach(`The battle again with ${name}`, (state) => {
    return state.mode === 'battle' && state.canAct && state.round > 0
  })
  await winBattle(game)
  await confirmResult(game)
}

async function reloadMatch(game: QuickGame): Promise<void> {
  await game.page.reload()
  await game.reach('The menu', ({ mode }) => mode === 'menu')
  await button(game.page, 'Resume match').tap()
  await reachMatch(game, 'The match again')
}

async function leaveGame({ page, reach }: QuickGame): Promise<void> {
  await button(page, 'Game menu').tap()
  await button(page, 'New game').tap()
  await button(page, 'Return to main menu').tap()
  await reach('The main menu', ({ mode }) => mode === 'menu')
}

const { game, host, close } = await openQuickBattles(kind)
try {
  await createMatch(game, host)
  await leaveGame(game)
  await startLocalGame(game)
  await fightQuickly(game)
  await confirmResult(game)
  await checkReplay(game, 'the cancel command')
  await checkReplay(game, 'the native button')
  await leaveGame(game)
  await reloadMatch(game)
  await checkNoReplay(game)
  await reloadMatch(game)
  await checkNoReplay(game)
  assert.deepEqual(host.failures, [], 'No refused request')
  game.finish()
  console.log('PASS', kind, 'a battle starts again in local games only')
} finally {
  await close()
}
