import assert from 'node:assert/strict'
import {
  button,
  createMatch,
  joinMatch,
  tablet,
  useLocalHost,
} from './hosted-match-steps.mjs'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mjs'
import { actionsOf, myTurn } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const readyAlone = 'Your game is ready to launch.'
const seat = (faction) => ({
  canPlay: 'PlayerOnly',
  allowedFactions: { anyOf: [faction] },
})
export const hostedSeats = {
  players: { red: seat('goonk:goonk'), blue: seat('core:castle') },
}
export const rival = {
  type: 'core:hero',
  subtype: 'core:knight',
  template: {
    animation: 'AH00_E.def',
    mask: ['VVV', 'VAV'],
    visitableFrom: ['+++', '+-+', '+++'],
  },
}

export const unitsOf = ({ battleUnits }) =>
  battleUnits
    .map(({ stackId, count, currentHealth, occupied }) => ({
      stackId,
      count,
      currentHealth,
      occupied,
    }))
    .sort((left, right) => left.stackId - right.stackId)
export const battleOf = (state) => ({
  round: state.round,
  activeStack: state.activeStack,
  units: unitsOf(state),
})

export const resultShown = ({ dialogKind }) => dialogKind === 'battle-result'

export async function defend(game) {
  const turn = game.turns()
  await actionsOf(game.page)
    .getByRole('button', { name: /Defend$/u })
    .tap()
  return game.reach(
    'The next decision',
    (state) => state.mode !== 'battle' || (state.canAct && game.turns() > turn),
  )
}

export async function comesBack(game, seat, host, unblock = async () => {}) {
  const joined = host.joins.length
  host.cut(seat)
  await unblock()
  const notice = game.page.getByText('Reconnecting', { exact: true })
  await notice.waitFor()
  await host.untilJoins(joined + 1)
  await notice.waitFor({ state: 'detached' })
}

export async function returnsToTurn(game, seat, host, label) {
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

export async function restartServer(games, { host, engine }) {
  for (const game of games) {
    await game.page.reload()
    await button(game.page, 'Resume match').waitFor()
  }
  await host.sleep()
  assert(!engine.running(), 'The match server is stopped')
  for (const game of games) await button(game.page, 'Resume match').tap()
}

export async function playHostedMatch(
  kind,
  scenario,
  play,
  { guests = 1, computerClient } = {},
) {
  const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER, {
    scenario,
    computerClient,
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
    while (games.length <= guests)
      games.push(await openNativeGame(kind, options))
    const [creator, ...others] = games
    await createMatch(creator, host, guests ? undefined : readyAlone)
    for (const guest of others) await joinMatch(guest, host)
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
