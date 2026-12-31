import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { action, actionsOf } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'

import type { Locator, Page } from 'playwright-core'
import type {
  LocalGame,
  LocalState,
} from './shared-device-native-e2e.types.mjs'

const portrait = { width: 390, height: 844 }
const button: (scope: Locator | Page, name: string) => Locator = (
  scope,
  name,
) => scope.getByRole('button', { name, exact: true })

async function select(choice: Locator): Promise<void> {
  await choice.tap()
  await expect(choice).toBeChecked()
}

async function startForTwo(game: LocalGame): Promise<void> {
  const { page } = game
  await button(page, 'New adventure').tap()
  await game.reach(
    'The lobby',
    ({ mode, lobbyReady, selectedMap }) =>
      mode === 'lobby' && lobbyReady && Boolean(selectedMap),
  )
  await button(page, 'Random map generator').tap()
  const generator = page.getByRole('region', { name: 'Random map generator' })
  await button(
    generator,
    'Increase Human players on the new map (hotseat)',
  ).tap()
  await select(generator.getByRole('radio', { name: 'Small' }))
  await button(generator, 'Generate and start').tap()
}

async function takeSeat(
  game: LocalGame,
  label: string,
  previous?: number,
): Promise<LocalState> {
  const { page } = game
  const question = page.getByRole('dialog', { name: 'Game message' })
  const waiting = await game.reach(
    `${label} is called`,
    ({ mode, turn, currentPlayer }) =>
      mode === 'dialog' && turn && currentPlayer !== previous,
  )
  assert.equal(waiting.players.filter(({ human }) => human).length, 2)
  const player = waiting.players.find(
    ({ color }) => color === waiting.currentPlayer,
  )
  if (player === undefined) {
    throw new Error('Missing local player')
  }

  const { name } = player
  await question.getByText(`${name}'s turn`).waitFor()
  await question.getByRole('button', { name: /Confirm$/ }).tap()
  const state = await game.reach(
    `${label} plays`,
    ({ mode, turn }) => mode === 'map' && turn,
  )
  assert.equal(state.currentPlayer, waiting.currentPlayer)
  await actionsOf(page).waitFor()
  return state
}

async function endTurn(game: LocalGame): Promise<void> {
  await action(game.page, 'End turn').tap()
}

for (const kind of ['chromium', 'webkit']) {
  const game: LocalGame = await openNativeGame(kind, {
    viewport: portrait,
    changes: {},
  })
  try {
    await startForTwo(game)
    const first = await takeSeat(game, 'The first player')
    await endTurn(game)
    const second = await takeSeat(
      game,
      'The second player',
      first.currentPlayer,
    )
    assert.equal(second.day, first.day, 'Both play the same day')
    await endTurn(game)
    const again = await takeSeat(
      game,
      'The first player again',
      second.currentPlayer,
    )
    assert.equal(again.currentPlayer, first.currentPlayer)
    if (first.day === undefined) {
      throw new Error('Missing starting day')
    }

    assert.equal(again.day, first.day + 1, 'The next day starts')
    assert.equal(again.heroName, first.heroName, 'His own hero is back')
    game.finish()
    console.log('PASS', kind, 'two players take turns on the same device')
  } finally {
    await game.close()
  }
}
