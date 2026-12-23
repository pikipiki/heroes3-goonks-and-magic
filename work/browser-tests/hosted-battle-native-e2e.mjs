import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  createMatch,
  joinMatch,
  tablet,
  useLocalHost,
} from './hosted-match-steps.mjs'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mjs'
import { actionsOf, myTurn, reachPlacement } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'
import { buildServicesMap, placeHero, troops } from './native-services-map.mjs'

const kind = process.env.TEST_BROWSER || 'chromium'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const scenario = 'MAPS/hosted-duel'
const [endTactics, retreat] = [35, 38]
const decisions = 4
const heroes = [
  placeHero('christian', [7, 9], {
    owner: 'red',
    army: troops(['pikeman', 60], ['archer', 20]),
    secondarySkills: [{ skill: 'core:tactics', level: 'basic' }],
  }),
  placeHero('valeska', [11, 9], {
    owner: 'blue',
    army: troops(['pikeman', 60], ['griffin', 20]),
  }),
]
const seats = { red: 'PlayerOrAI', blue: 'PlayerOrAI' }

function offerDuel(engine) {
  writeFileSync(
    path.join(engine.game, 'Maps/hosted-duel.vmap'),
    buildServicesMap('Hosted duel', heroes, [], seats),
  )
  const scenarios = async (players) =>
    (await engine.scenarios(players)).filter((map) => map.id === scenario)
  return { ...engine, scenarios }
}

const actingGame = (games) =>
  Promise.any(
    games.map(async (game) => {
      await myTurn(game)
      return game
    }),
  )

async function defend(game) {
  const turn = game.turns()
  await actionsOf(game.page)
    .getByRole('button', { name: /Defend$/u })
    .tap()
  await game.reach(
    'The end of the turn',
    ({ canAct }) => !canAct || game.turns() > turn,
  )
}

async function fight(games) {
  const [creator, guest] = games
  const { canEndTactics } = await reachPlacement(creator)
  assert(canEndTactics, 'The attacker places its troops')
  await guest.reach('The battle of the guest', ({ mode }) => mode === 'battle')
  assert(!guest.state().canEndTactics, 'The defender waits')
  await creator.command(endTactics)
  const acted = new Set()
  for (let turn = 0; turn < decisions || acted.size < games.length; turn++) {
    const game = await actingGame(games)
    await defend(game)
    acted.add(game)
  }
}

async function leaveBattle(games) {
  const loser = await actingGame(games)
  await loser.command(retreat)
  await loser.page
    .getByRole('dialog', { name: 'Game message' })
    .getByRole('button', { name: /Confirm$/u })
    .tap()
  for (const game of games) {
    await game.reach(
      'The result',
      ({ dialogKind }) => dialogKind === 'battle-result',
    )
    const title = game === loser ? 'Defeat' : 'Victory'
    await game.page
      .getByRole('dialog', { name: title })
      .getByRole('button', { name: /Confirm$/u })
      .tap()
  }
}

const engine = offerDuel(openNativeMatchServer(process.env.GOONK_MATCH_SERVER))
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
  await fight(games)
  await leaveBattle(games)
  assert.deepEqual(host.failures, [], 'No refused request')
  for (const game of games) game.finish()
  console.log('PASS', kind, 'two seats fight and one of them retreats')
} finally {
  for (const game of games) await game.close()
  site.close()
  await host.close()
  engine.remove()
}
