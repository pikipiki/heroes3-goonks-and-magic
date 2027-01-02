import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  createMatch,
  reachMatch,
  tablet,
  useLocalHost,
} from './hosted-match-steps.mts'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mts'
import { actionsOf, reachFight } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'
import {
  buildServicesMap,
  place,
  placeHero,
  troops,
} from './native-services-map.mts'

import type { Locator, Page } from 'playwright-core'
import type { SharedBattleGame } from './shared-battle-native-e2e.types.mts'
import type { HostedScenarioEngine } from './hosted-match-steps.types.mts'

const kind = process.env.TEST_BROWSER || 'chromium'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const scenario = 'MAPS/hosted-return'
const button = (scope: Locator | Page, name: string | RegExp): Locator =>
  scope.getByRole('button', { name })
const peasants = (tile: [number, number]) =>
  place('monster', 'core:peasant', tile, {
    amount: 1,
    character: 'savage',
    neverFlees: true,
  })
const map = buildServicesMap(
  'Hosted return',
  [
    placeHero('christian', [7, 9], { army: troops(['blackDragon', 5]) }),
    peasants([12, 9]),
    peasants([15, 9]),
  ],
  [],
  { red: 'PlayerOrAI', blue: 'PlayerOrAI' },
)

async function winBattle(game: SharedBattleGame): Promise<number> {
  const { page } = game
  const first = await reachFight(game)
  while (game.state().mode === 'battle') {
    const turn = game.turns()
    await button(actionsOf(page), /Defend$/u).tap()
    await game.reach(
      'The next turn',
      ({ mode, canAct }) =>
        mode !== 'battle' || (canAct && game.turns() > turn),
    )
  }
  const result = page.getByRole('dialog', { name: 'Victory' })
  await button(result, /Confirm$/u).tap()
  await game.reach('The map', ({ mode, turn }) => mode === 'map' && turn)
  return first.battleUnits.length
}

async function returnToMatch(game: SharedBattleGame): Promise<void> {
  await game.page.reload()
  await game.reach('The menu', ({ mode }) => mode === 'menu')
  await button(game.page, 'Resume match').tap()
  await reachMatch(game, 'The match again')
}

const engine: HostedScenarioEngine = openNativeMatchServer(
  process.env.GOONK_MATCH_SERVER,
)
writeFileSync(path.join(engine.game, 'Maps/hosted-return.vmap'), map)
const host = openLocalMatchHost({
  ...engine,
  scenarios: async (players: string | number | null) =>
    (await engine.scenarios(players)).filter((entry) => entry.id === scenario),
})
const site = await openLocalSite({ origin, service: host.service })
let game: SharedBattleGame | undefined
try {
  game = await openNativeGame(kind, {
    viewport: tablet,
    changes: {},
    site: site.origin,
    prepare: useLocalHost(host),
  })
  await createMatch(game, host)
  const troopsBefore = await winBattle(game)
  await returnToMatch(game)
  assert.equal(await winBattle(game), troopsBefore, 'The second battle')
  assert.deepEqual(host.failures, [], 'No refused request')
  game.finish()
  console.log('PASS', kind, 'a returning player fights again')
} finally {
  await game?.close()
  site.close()
  await host.close()
  engine.remove()
}
