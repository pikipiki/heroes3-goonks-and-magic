import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  button,
  createMatch,
  reachMatch,
  tablet,
  useLocalHost,
} from './hosted-match-steps.mjs'
import { openLocalMatchHost } from './local-match-host.mjs'
import { openLocalSite } from './local-site.mjs'
import { actionsOf, startAdventure } from './native-battle-steps.mjs'
import { mapName, openNativeGame } from './native-game.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'
import {
  buildServicesMap,
  place,
  placeHero,
  troops,
} from './native-services-map.mjs'

const kind = process.env.TEST_BROWSER || 'chromium'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const scenario = 'MAPS/battle-replay'
const replayPlace = [221, 540, 1]
const savedTweaks = 'settings.gameTweaks={'
const peasants = (column) =>
  place('monster', 'core:peasant', [column, 9], {
    amount: 1,
    character: 'savage',
    neverFlees: true,
  })
const map = (name) =>
  buildServicesMap(
    name,
    [
      placeHero('christian', [7, 9], { army: troops(['blackDragon', 5]) }),
      ...[12, 15, 18].map(peasants),
    ],
    [],
    { red: 'PlayerOrAI', blue: 'PlayerOrAI' },
  )

function useQuickCombat(page) {
  assert(page.includes(savedTweaks), 'The page writes the engine settings')
  return page.replace(
    savedTweaks,
    `settings.adventure={...settings.adventure,quickCombat:true};${savedTweaks}`,
  )
}

const isResult = ({ dialogKind }) => dialogKind === 'battle-result'
const result = ({ page }) => page.getByRole('dialog', { name: 'Victory' })
const onMap = ({ mode, turn, heroMoving, onlineGame, autosaveAllowed }) =>
  mode === 'map' && turn && !heroMoving && (onlineGame || autosaveAllowed)

async function fightQuickly(game) {
  await game.reach('A quiet map', onMap)
  await game.command(29, 3)
  await game.command(6)
  await game.settle()
  await game.prepare({ pointer: [433, 281, 4] })
  await game.reach('The path', ({ hasPath }) => hasPath)
  await game.command(2)
  await game.reach('The result', isResult)
  await result(game).waitFor()
}

async function confirmResult(game) {
  await result(game)
    .getByRole('button', { name: /Confirm$/u })
    .tap()
  await game.reach('The map', onMap)
}

const attempts = {
  'the Escape key': ({ page }) => page.keyboard.press('Escape'),
  'the cancel command': (game) => game.command(0),
  'the native button': (game) => game.prepare({ pointer: replayPlace }),
}

async function checkNoReplay(game) {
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

async function winBattle(game) {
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

async function checkReplay(game, name) {
  await fightQuickly(game)
  await attempts[name](game)
  await game.reach(`The battle again with ${name}`, (state) => {
    return state.mode === 'battle' && state.canAct && state.round > 0
  })
  await winBattle(game)
  await confirmResult(game)
}

async function reloadMatch(game) {
  await game.page.reload()
  await game.reach('The menu', ({ mode }) => mode === 'menu')
  await button(game.page, 'Resume match').tap()
  await reachMatch(game, 'The match again')
}

async function startLocalGame(game) {
  await game.page.getByRole('button', { name: 'New adventure' }).waitFor()
  await game.prepare({ file: map(mapName).toString('base64') })
  await startAdventure(game)
  assert.equal(game.state().onlineGame, false, 'The adventure is local')
}

async function leaveGame({ page, reach }) {
  await button(page, 'Game menu').tap()
  await button(page, 'New game').tap()
  await button(page, 'Return to main menu').tap()
  await reach('The main menu', ({ mode }) => mode === 'menu')
}

const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER)
writeFileSync(
  path.join(engine.game, 'Maps/battle-replay.vmap'),
  map('Battle replay'),
)
const host = openLocalMatchHost({
  ...engine,
  scenarios: async (players) =>
    (await engine.scenarios(players)).filter((entry) => entry.id === scenario),
})
const site = await openLocalSite({
  origin,
  service: host.service,
  rewritePage: useQuickCombat,
})
let game
try {
  game = await openNativeGame(kind, {
    viewport: tablet,
    changes: {},
    site: site.origin,
    prepare: useLocalHost(host),
  })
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
  await game?.close()
  site.close()
  await host.close()
  engine.remove()
}
