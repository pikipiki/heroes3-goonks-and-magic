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

const kind = process.env.TEST_BROWSER || 'chromium'
const landscape = { width: 844, height: 390 }
const localPlayers = 2
const [openLobby, defend, aim] = [20, 13, [14, 3]]
const [pikemen, archers] = [0, 1]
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
const seats = { red: 'PlayerOrAI', blue: 'PlayerOrAI' }
const button = (scope, name) => scope.getByRole('button', { name })

async function startForTwo(game) {
  const { page } = game
  const map = buildServicesMap(mapName, heroes, [], seats)
  await game.prepare({ file: map.toString('base64') })
  await game.command(openLobby, localPlayers)
  await game.reach(
    'The lobby',
    ({ mode, lobbyReady }) => mode === 'lobby' && lobbyReady,
  )
  await button(page, /Browse maps/u).tap()
  await button(page, new RegExp(mapName, 'u')).tap()
  await game.reach(
    'The map for two',
    ({ selectedMap, lobbyHumanCount }) =>
      selectedMap === mapName && lobbyHumanCount === localPlayers,
  )
  await button(page, 'Start adventure').tap()
  await game.reach('The call', ({ mode, turn }) => mode === 'dialog' && turn)
  await button(
    page.getByRole('dialog', { name: 'Game message' }),
    /Confirm$/u,
  ).tap()
  await game.reach('The map', ({ mode, turn }) => mode === 'map' && turn)
}

const letDefend = (game) => endTurn(game, () => game.command(defend))

async function playUntil(game, unit) {
  let state = await myTurn(game)
  for (let turn = 0; turn < turnsBeforeArchers; turn++) {
    if (state.activeStack === unit) return state
    state = await letDefend(game)
  }
  throw new Error(`Troop ${unit} never played`)
}

async function hypnotize(game) {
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
  await game.command(...aim, target.occupied[0])
  await myTurn(game, ({ spellTargeting }) => !spellTargeting)
}

const game = await openNativeGame(kind, { viewport: landscape, changes: {} })
try {
  await startForTwo(game)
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
