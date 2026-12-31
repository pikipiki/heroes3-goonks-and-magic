import assert from 'node:assert/strict'
import {
  action,
  chooseMore,
  endTurn,
  myTurn,
  reachFight,
} from './native-battle-steps.mjs'
import { mapName, openNativeGame } from './native-game.mjs'
import { buildServicesMap, placeHero, troops } from './native-services-map.mjs'
import { localSeats, startForTwo } from './shared-device-steps.mts'

import type { Locator, Page } from 'playwright-core'
import type {
  SharedBattleGame,
  BattleTurn,
} from './shared-battle-native-e2e.types.mjs'

const kind = process.env.TEST_BROWSER || 'chromium'
const landscape = { width: 844, height: 390 }
const [defend, aim]: [number, [number, number]] = [13, [14, 3]]
const [pikemen, archers]: [number, number] = [0, 1]
const turnsBeforeArchers = 12
const heroes = [
  placeHero('christian', [7, 9], {
    owner: 'red',
    army: troops(['pikeman', 200]),
    spellBook: ['core:hypnotize'],
    artifacts: { spellbook: 'core:spellBook' },
    primarySkills: { attack: 1, defence: 1, spellpower: 9, knowledge: 40 },
  }),
  placeHero('valeska', [11, 9], {
    owner: 'blue',
    army: troops(['archer', 5]),
  }),
]
const button: (scope: Locator | Page, name: RegExp) => Locator = (
  scope,
  name,
) => scope.getByRole('button', { name })

const letDefend: (game: SharedBattleGame) => Promise<BattleTurn> = (game) =>
  endTurn(game, () => game.command(defend))

async function playUntil(
  game: SharedBattleGame,
  unit: number,
): Promise<BattleTurn> {
  let state = await myTurn(game)
  for (let turn = 0; turn < turnsBeforeArchers; turn++) {
    if (state.activeStack === unit) return state
    state = await letDefend(game)
  }
  throw new Error(`Troop ${unit} never played`)
}

async function hypnotize(game: SharedBattleGame): Promise<void> {
  const { page } = game
  await chooseMore(page, 'Magic')
  const book = page.getByRole('dialog', { name: 'Spellbook', exact: true })
  await button(book, /^Hypnotize/u).tap()
  await button(book, /^Choose target/u).tap()
  const { battleUnits } = await myTurn(
    game,
    ({ spellTargeting }) => spellTargeting,
  )
  const target = battleUnits.find(({ stackId }) => stackId === archers)
  if (target === undefined) {
    throw new Error('Missing archers')
  }

  if (target.occupied[0] === undefined) {
    throw new Error('Missing target cell')
  }

  await game.command(...aim, target.occupied[0])
  await myTurn(game, ({ spellTargeting }) => !spellTargeting)
}

const game: SharedBattleGame = await openNativeGame(kind, {
  viewport: landscape,
  changes: {},
})
try {
  await startForTwo(game, buildServicesMap(mapName, heroes, [], localSeats))
  await reachFight(game)
  await playUntil(game, pikemen)
  await hypnotize(game)
  await playUntil(game, archers)
  await action(game.page, '⛨ Defend').tap()
  await game.reach(
    'The troop after the hypnotized archers',
    ({ canAct, activeStack }) => canAct && activeStack !== archers,
  )
  assert.equal(game.state().mode, 'battle')
  game.finish()
  console.log('PASS', kind, 'a hypnotized troop obeys the other local player')
} finally {
  await game.close()
}
