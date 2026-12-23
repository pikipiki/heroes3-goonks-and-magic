import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  button,
  createMatch,
  joinMatch,
  tablet,
  useLocalHost,
} from './hosted-match-steps.mjs'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mjs'
import {
  actionsOf,
  guard,
  hero,
  myTurn,
  reachPlacement,
} from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'
import { buildScenario } from './native-scenario.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const kinds = (process.env.TEST_BROWSER ?? 'chromium,webkit').split(',')
const hostSeat = 0
const guestSeat = 1
const playedTurns = 2
const seat = (faction) => ({
  canPlay: 'PlayerOnly',
  allowedFactions: { anyOf: [faction] },
})
const seats = {
  players: { red: seat('goonk:goonk'), blue: seat('core:castle') },
}
const tactician = hero(
  [
    ['archer', 8],
    ['pikeman', 60],
  ],
  { secondarySkills: { 'core:tactics': 'basic' } },
)
const rival = {
  type: 'core:hero',
  subtype: 'core:knight',
  template: {
    animation: 'AH00_E.def',
    mask: ['VVV', 'VAV'],
    visitableFrom: ['+++', '+-+', '+++'],
  },
}

const monsters = buildScenario(
  'Hosted Monsters',
  {
    goonkHero: tactician,
    trainingGuard: { ...guard(2), subtype: 'core:blackDragon' },
  },
  seats,
)
const victory = buildScenario(
  'Hosted Victory',
  {
    goonkHero: hero([['blackDragon', 20]]),
    trainingGuard: { ...guard(26), subtype: 'core:ogre' },
  },
  seats,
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
  seats,
)

const unitsOf = ({ battleUnits }) =>
  battleUnits
    .map(({ stackId, count, currentHealth, occupied }) => ({
      stackId,
      count,
      currentHealth,
      occupied,
    }))
    .sort((left, right) => left.stackId - right.stackId)
const battleOf = (state) => ({
  round: state.round,
  activeStack: state.activeStack,
  units: unitsOf(state),
})

const resultShown = ({ dialogKind }) => dialogKind === 'battle-result'

async function defend(game) {
  const turn = game.turns()
  await actionsOf(game.page)
    .getByRole('button', { name: /Defend$/u })
    .tap()
  return game.reach(
    'The next decision',
    (state) => state.mode !== 'battle' || (state.canAct && game.turns() > turn),
  )
}

async function comesBack(game, seat, host, unblock = async () => {}) {
  const joined = host.joins.length
  host.cut(seat)
  await unblock()
  const notice = game.page.getByText('Reconnecting', { exact: true })
  await notice.waitFor()
  await host.untilJoins(joined + 1)
  await notice.waitFor({ state: 'detached' })
}

async function returnsToTurn(game, seat, host, label) {
  const before = battleOf(game.state())
  const startedAt = performance.now()
  await comesBack(game, seat, host)
  const state = await myTurn(
    game,
    ({ activeStack }) => activeStack === before.activeStack,
  )
  const duration = Math.round(performance.now() - startedAt)
  console.log(JSON.stringify({ kind: game.kind, label, duration }))
  assert.deepEqual(battleOf(state), before, `${label}: the same battle`)
}

async function restartServer(games, { host, engine }) {
  for (const game of games) {
    await game.page.reload()
    await button(game.page, 'Resume match').waitFor()
  }
  await host.sleep()
  assert(!engine.running(), 'The match server is stopped')
  for (const game of games) await button(game.page, 'Resume match').tap()
}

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

async function playMatch(kind, scenario, play) {
  const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER, {
    scenario,
  })
  const host = openLocalMatchHost(engine)
  const site = await openLocalSite({ origin, service: host.service })
  const options = {
    viewport: tablet,
    changes: {},
    site: site.origin,
    prepare: useLocalHost(host),
  }
  const games = []
  try {
    for (const each of [kind, kind])
      games.push(await openNativeGame(each, options))
    const [creator, guest] = games
    await createMatch(creator, host)
    await joinMatch(guest, host)
    await play(games, { host, engine })
    assert.deepEqual(host.failures, [], 'No refused request')
    for (const game of games) game.finish()
  } finally {
    for (const game of games) await game.close()
    site.close()
    await host.close()
    engine.remove()
  }
}

for (const kind of kinds) {
  await playMatch(kind, monsters, fightsMonsters)
  console.log(`PASS ${kind} returns to a battle against monsters`)
  await playMatch(kind, victory, gainsLevel)
  console.log(`PASS ${kind} returns to the choice of a new level`)
  await playMatch(kind, players, fightsPlayer)
  console.log(`PASS ${kind} returns to a battle between players`)
}
