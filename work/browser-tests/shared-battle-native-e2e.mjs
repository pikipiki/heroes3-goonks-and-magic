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
import { localSeats, startForTwo } from './shared-device-steps.mjs'

const kind = process.env.TEST_BROWSER || 'chromium'
const landscape = { width: 844, height: 390 }
const [defend, aim] = [13, [14, 3]]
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
const button = (scope, name) => scope.getByRole('button', { name })

const letDefend = (game) => endTurn(game, () => game.command(defend))

async function playUntil(game, unit) {
  let state = await myTurn(game)
  for (let turn = 0; turn < turnsBeforeArchers; turn++) {
    if (state.activeStack === unit) return state
    state = await letDefend(game)
  }
  throw new Error(`Troop ${unit} never played`)
}

function hypnosisSnapshot(game, moment) {
  const { mode, dialogKind, round, activeStack, canAct, spellTargeting, spellbook } =
    game.state()
  const { heroName, mana, manaLimit, readOnly, inCombat, heroSpellPower, spells } =
    spellbook ?? {}
  const visibleSpells = spells?.map(({ id, name, cost, enabled, target }) => ({
    id,
    name,
    cost,
    enabled,
    target,
  }))
  console.log(
    'Shared Hypnosis state',
    JSON.stringify({
      moment,
      mode,
      dialogKind,
      round,
      activeStack,
      canAct,
      spellTargeting,
      heroName,
      mana,
      manaLimit,
      readOnly,
      inCombat,
      heroSpellPower,
      visibleSpells,
    }),
  )
}

const traceTimeout = 3000

async function tapHypnosisTarget(game, book) {
  const confirm = button(book, /^Choose target/u)
  if (process.env.GOONK_TRACE_SHARED_HYPNOSIS !== '1') {
    await confirm.tap()
    return
  }
  hypnosisSnapshot(game, 'before Choose target')
  try {
    await confirm.tap()
  } catch (error) {
    hypnosisSnapshot(game, 'after Choose target failed')
    try {
      console.log(
        'Shared Hypnosis spellbook',
        await book.ariaSnapshot({ timeout: traceTimeout }),
      )
    } catch (snapshotError) {
      console.log(
        'Shared Hypnosis spellbook snapshot failed:',
        snapshotError.message,
      )
    }
    throw error
  }
}

async function hypnotize(game) {
  const { page } = game
  await chooseMore(page, 'Magic')
  const book = page.getByRole('dialog', { name: 'Spellbook', exact: true })
  await button(book, /^Hypnotize/u).tap()
  await tapHypnosisTarget(game, book)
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
