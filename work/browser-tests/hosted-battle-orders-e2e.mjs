import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { changeTypes } from './native-match-messages.mjs'
import { orders } from './native-match-orders.mjs'
import { sitDown } from './native-match-seat.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'
import {
  buildServicesMap,
  placeHero,
  placeTown,
  troops,
} from './native-services-map.mjs'

const [red, blue, monsters] = [0, 1, 255]
const actions = {
  endTactics: 1,
  retreat: 2,
  surrender: 3,
  spell: 4,
  walk: 5,
  defend: 7,
}
const noUnit = -1
const units = Array.from({ length: 16 }, (empty, index) => index)
const dialogs = Array.from({ length: 40 }, (empty, index) => index)
const rounds = Array.from({ length: 6 }, (empty, index) => index)
const griffins = 2
const hypnosisArchers = 1
const hypnosisDuel = { scenario: 'hypnosis-duel', row: 9, defender: 11 }
const seats = { red: 'PlayerOrAI', blue: 'PlayerOrAI' }
const freeHex = 116
const journalLength = 60
const duels = [
  {
    row: 12,
    defender: 14,
    heroes: ['christian', 'valeska'],
    pikemen: 200,
    tactics: true,
  },
  { row: 15, defender: 14, heroes: ['orrin', 'edric'], pikemen: 50 },
]
const magician = {
  spellBook: ['core:magicArrow', 'core:hypnotize', 'core:haste'],
  artifacts: { spellbook: 'core:spellBook' },
  primarySkills: { attack: 1, defence: 1, spellpower: 9, knowledge: 40 },
}

function installMap(game) {
  const skilled = (skill) => [{ skill: `core:${skill}`, level: 'expert' }]
  const heroes = duels.flatMap(
    ({ row, defender, pikemen, tactics, ...duel }) => [
      placeHero(duel.heroes[0], [defender + 1, row], {
        ...magician,
        owner: 'red',
        army: troops(['pikeman', pikemen], ['archer', 20]),
        secondarySkills: skilled('airMagic'),
      }),
      placeHero(duel.heroes[1], [defender, row], {
        ...magician,
        owner: 'blue',
        army: troops(['griffin', 20], ['archer', 5]),
        secondarySkills: tactics ? skilled('tactics') : [],
      }),
    ],
  )
  const objects = [...heroes, placeTown(['villageHall', 'fort'])]
  writeFileSync(
    path.join(game, 'Maps/duels.vmap'),
    buildServicesMap('Duels', objects, [], seats),
  )
}

function installHypnosisMap(game) {
  const { row, defender, scenario } = hypnosisDuel
  const heroes = [
    placeHero('christian', [defender + 1, row], {
      ...magician,
      owner: 'red',
      army: troops(['pikeman', 200]),
      spellBook: ['core:hypnotize'],
      secondarySkills: [{ skill: 'core:airMagic', level: 'expert' }],
    }),
    placeHero('valeska', [defender, row], {
      owner: 'blue',
      army: troops(['archer', 5]),
      secondarySkills: [],
    }),
  ]
  writeFileSync(
    path.join(game, `Maps/${scenario}.vmap`),
    buildServicesMap('Hypnosis duel', heroes, [], seats),
  )
}

const give = (battle, side, action, { unit = noUnit, spell, targets } = {}) =>
  orders.battle({ battle, side, unit, action, spell, targets })
const cast = (battle, side, spell, unit) =>
  give(battle, side, actions.spell, {
    spell: `core:${spell}`,
    targets: [[unit, noUnit]],
  })

async function refused(seat, order, label, player) {
  assert.equal(await seat.ask(order, player), false, label)
}
async function accepted(seat, order, label) {
  assert.equal(await seat.ask(order), true, label)
}

async function defendOnce(seat, battle, side, excludedUnit = noUnit) {
  const played = []
  for (const unit of units) {
    if (unit === excludedUnit) {
      continue
    }

    if (await seat.ask(give(battle, side, actions.defend, { unit }))) {
      played.push(unit)
    }
  }

  return played
}

async function untilTurnOf(match, battle, color) {
  const other = color === red ? blue : red
  const played = []
  let last
  do {
    last = await defendOnce(match[other], battle, other)
    played.push(...last)
  } while (last.length > 0)
  return played
}

async function checkTactics(match, battle) {
  const host = match[red]
  const move = { unit: griffins, targets: [[undefined, freeHex]] }
  await refused(host, give(battle, red, actions.endTactics), 'Not its tactics')
  await refused(host, give(battle, red, actions.walk, move), 'Not its troop')
  await refused(host, give(battle, blue, actions.walk, move), 'Not its side')
  await refused(host, give(battle, red, actions.retreat), 'Not its moment')
  const guest = match[blue]
  await accepted(guest, give(battle, blue, actions.endTactics), 'Tactics end')
  for (const seat of [guest, host])
    for (const side of [red, blue])
      await refused(seat, give(battle, side, actions.endTactics), 'Only once')
}

async function checkSides(match, battle) {
  await untilTurnOf(match, battle, red)
  const { retreat, surrender, defend } = actions
  const host = match[red]
  await refused(host, cast(battle, blue, 'haste', griffins), 'Their hero')
  await refused(host, give(battle, blue, retreat), 'Their retreat')
  await refused(host, give(battle, blue, surrender), 'Their surrender')
  for (const unit of units)
    await refused(host, give(battle, blue, defend, { unit }), 'Their side')
  const guest = match[blue]
  await refused(guest, cast(battle, blue, 'haste', griffins), 'Not its turn')
  await refused(guest, give(battle, blue, retreat), 'Not its turn')
  await refused(guest, give(battle, red, retreat), 'Not its side')
  for (const color of [red, monsters])
    await refused(guest, give(battle, red, retreat), 'Not its seat', color)
}

async function checkHypnosis(match, battle) {
  const [host, guest] = [match[red], match[blue]]
  await untilTurnOf(match, battle, red)
  const spell = cast(battle, red, 'hypnotize', hypnosisArchers)
  const { accepted: spellAccepted, changes } = await host.follow(spell)

  assert.equal(spellAccepted, true, 'Own spell on the five blue archers')
  assert(
    changes.includes(changeTypes.battleSpellCast),
    'The server cast Hypnosis',
  )
  assert(
    changes.includes(changeTypes.stackEffect),
    'The server applied Hypnosis',
  )

  const order = (side) =>
    give(battle, side, actions.defend, { unit: hypnosisArchers })
  for (const round of rounds) {
    await defendOnce(guest, battle, blue, hypnosisArchers)
    await refused(guest, order(blue), `Hypnotized in round ${round}`)
    if (await host.ask(order(blue))) return
    await defendOnce(host, battle, red, hypnosisArchers)
  }
  throw new Error('The hypnotized troop never obeyed')
}

async function closeBattle(match) {
  for (const seat of [match[red], match[blue]])
    for (const dialog of dialogs) await seat.ask(orders.answer(dialog, 0))
}

async function openDuel(install, scenario, check) {
  const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER)
  const match = []
  try {
    install(engine.game)
    await engine.start({
      scenario: `MAPS/${scenario}`,
      factions: [null, null],
      seats: [red, blue],
    })
    match.push(sitDown(engine, red), sitDown(engine, blue))
    for (const seat of match) await accepted(seat, orders.ready(), 'The map')
    await check(match)
  } catch (error) {
    console.error(engine.journal.slice(-journalLength).join('\n'))
    throw error
  } finally {
    for (const seat of match) seat.leave()
    await engine.stop()
    engine.remove()
  }
}

function attack(match, { row, defender }, hero) {
  return accepted(match[red], orders.move(hero, [defender, row]), 'The attack')
}

async function checkBattleOrders(match) {
  await attack(match, duels[0], 0)
  await checkTactics(match, 0)
  await checkSides(match, 0)
  await untilTurnOf(match, 0, blue)
  await accepted(match[blue], give(0, blue, actions.retreat), 'Own retreat')
  await closeBattle(match)
  await attack(match, duels[1], 2)
  await untilTurnOf(match, 1, red)
  await accepted(match[red], give(1, red, actions.surrender), 'Own surrender')
}

async function checkHypnosisDuel(match) {
  await attack(match, hypnosisDuel, 0)
  await checkHypnosis(match, 0)
}

await openDuel(installMap, 'duels', checkBattleOrders)
await openDuel(installHypnosisMap, hypnosisDuel.scenario, checkHypnosisDuel)
console.log('PASS each battle order comes from the player of that side')
