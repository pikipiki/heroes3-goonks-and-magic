import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  battleOf,
  comesBack,
  defend,
  hostedSeats,
  playHostedMatch,
  restartServer,
  resultShown,
  returnsToTurn,
  rival,
  unitsOf,
} from './hosted-battle-steps.mjs'
import {
  actionsOf,
  guard,
  hero,
  myTurn,
  reachPlacement,
} from './native-battle-steps.mjs'
import { buildScenario } from './native-scenario.mjs'

const kinds = (process.env.TEST_BROWSER ?? 'chromium,webkit').split(',')
const hostSeat = 0
const guestSeat = 1
const playedTurns = 2
const tactician = hero(
  [
    ['archer', 8],
    ['pikeman', 60],
  ],
  { secondarySkills: { 'core:tactics': 'basic' } },
)
const monsters = buildScenario(
  'Hosted Monsters',
  {
    goonkHero: tactician,
    trainingGuard: { ...guard(2), subtype: 'core:blackDragon' },
  },
  hostedSeats,
)
const victory = buildScenario(
  'Hosted Victory',
  {
    goonkHero: hero([['blackDragon', 20]]),
    trainingGuard: { ...guard(26), subtype: 'core:ogre' },
  },
  hostedSeats,
)
const twoFights = buildScenario(
  'Hosted Fights',
  {
    goonkHero: hero([['blackDragon', 20]]),
    trainingGuard: { ...guard(1), subtype: 'core:peasant' },
    trainingOgre: { x: 15, y: 9, options: { amount: 60 } },
  },
  hostedSeats,
)
const players = buildScenario(
  'Hosted Rivals',
  {
    goonkHero: tactician,
    trainingGuard: {
      ...rival,
      ...hero([['pikeman', 30]], { type: 'core:orrin', owner: 'blue' }),
      x: guard(1).x,
    },
  },
  hostedSeats,
)

const confirm = ({ page }) =>
  page.getByRole('button', { name: /Confirm$/u }).tap()

async function losesOnce(games, match) {
  const [creator] = games
  while (creator.state().mode === 'battle') await defend(creator)
  await creator.reach('The defeat', resultShown)
  await comesBack(creator, hostSeat, match.host, () => confirm(creator))
  await creator.reach('The defeat after a return', resultShown)
  await restartServer(games, match)
  await creator.reach('The defeat after a restart', resultShown)
  await confirm(creator)
  const defeated = ({ mode, towns, heroes }) =>
    mode === 'map' && Boolean(towns) && !heroes
  await creator.reach('The map after the defeat', defeated)
  await restartServer(games, match)
  await creator.reach('The defeat is final', defeated)
}

async function choicesAfterResult(game) {
  await game.reach('The result', resultShown)
  await confirm(game)
  await game.reach(
    'The new level',
    (state) => state.mode === 'dialog' && !resultShown(state),
  )
  await expect(game.page.getByRole('button')).toHaveCount(3)
  return game.page.getByRole('button').allInnerTexts()
}

async function gainsLevel(games, match) {
  const [creator] = games
  await reachPlacement(creator)
  while (creator.state().mode === 'battle') await defend(creator)
  const offered = await choicesAfterResult(creator)
  await comesBack(creator, hostSeat, match.host)
  assert.deepEqual(await choicesAfterResult(creator), offered, 'Same choices')
  await restartServer(games, match)
  assert.deepEqual(await choicesAfterResult(creator), offered, 'Same choices')
  await creator.page.getByRole('button').first().tap()
  await confirm(creator)
  await creator.reach(
    'The accepted choice',
    ({ mode, dialogKind }) =>
      mode === 'map' || dialogKind === 'commander-level-up',
  )
}

async function fightsAgain(games, match) {
  const [creator] = games
  const { host } = match
  await reachPlacement(creator)
  while (creator.state().mode === 'battle') await defend(creator)
  await creator.reach('The victory', resultShown)
  await confirm(creator)
  await creator.reach('The map', ({ mode, turn }) => mode === 'map' && turn)
  await comesBack(creator, hostSeat, host)
  await reachPlacement(creator)
  await myTurn(creator)
  await defend(creator)
  await returnsToTurn(creator, hostSeat, host, 'second battle')
  const before = battleOf(creator.state())
  await restartServer(games, match)
  assert.deepEqual(battleOf(await myTurn(creator)), before, 'Same battle')
}

async function fightsMonsters(games, match) {
  const [creator, guest] = games
  const { host } = match
  const { canEndTactics } = await reachPlacement(creator)
  assert(canEndTactics, 'The deployment is offered')
  await comesBack(creator, hostSeat, host)
  await creator.reach('The deployment again', (state) => state.canEndTactics)
  await creator.command(35)
  await myTurn(creator)
  await returnsToTurn(creator, hostSeat, host, 'first turn')
  for (let turn = 0; turn < playedTurns; turn += 1) await defend(creator)
  await returnsToTurn(creator, hostSeat, host, 'after a few turns')
  await comesBack(guest, guestSeat, host)
  await guest.reach('The other player', ({ mode }) => mode === 'map')
  const before = battleOf(creator.state())
  await restartServer(games, match)
  const state = await myTurn(
    creator,
    ({ activeStack }) => activeStack === before.activeStack,
  )
  assert.deepEqual(battleOf(state), before, 'The battle after a restart')
  await losesOnce(games, match)
}

async function actingSeat(games) {
  return Promise.any(
    games.map(async (game, seat) => {
      await myTurn(game)
      return seat
    }),
  )
}

async function passTurn(game) {
  const turn = game.turns()
  await actionsOf(game.page)
    .getByRole('button', { name: /Defend$/u })
    .tap()
  await game.reach(
    'The end of the turn',
    ({ canAct }) => !canAct || game.turns() > turn,
  )
}

async function fightsPlayer(games, match) {
  const { host } = match
  const [creator] = games
  await reachPlacement(creator)
  await creator.command(35)
  const acted = new Set()
  while (acted.size < games.length) {
    const seat = await actingSeat(games)
    const other = games.length - 1 - seat
    await comesBack(games[other], other, host)
    await games[other].reach(
      'The same battle for the waiting player',
      (state) =>
        state.mode === 'battle' &&
        isDeepStrictEqual(unitsOf(state), unitsOf(games[seat].state())),
    )
    await returnsToTurn(games[seat], seat, host, `player ${seat}`)
    acted.add(seat)
    await passTurn(games[seat])
  }
  const seat = await actingSeat(games)
  const before = battleOf(games[seat].state())
  await restartServer(games, match)
  const state = await myTurn(games[seat])
  assert.deepEqual(battleOf(state), before, 'The same battle after a restart')
}

for (const kind of kinds) {
  await playHostedMatch(kind, monsters, fightsMonsters)
  console.log(`PASS ${kind} returns to a battle against monsters`)
  await playHostedMatch(kind, victory, gainsLevel)
  console.log(`PASS ${kind} returns to the choice of a new level`)
  await playHostedMatch(kind, twoFights, fightsAgain)
  console.log(`PASS ${kind} fights again after a return`)
  await playHostedMatch(kind, players, fightsPlayer)
  console.log(`PASS ${kind} returns to a battle between players`)
}
