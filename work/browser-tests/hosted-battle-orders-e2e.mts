import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { orders } from './native-match-orders.mjs'
import { sitDown } from './native-match-seat.mts'
import { openNativeMatchServer } from './native-match-server.mjs'
import {
  buildServicesMap,
  placeHero,
  placeTown,
  troops,
} from './native-services-map.mts'

import type {
  DuelLayout,
  BattleSelection,
  BattleSeat,
  BattleMatch,
} from './hosted-battle-orders-e2e.types.mts'

import type { BattleOrder } from './native-match-orders.types.mts'

const [red, blue, monsters]: [0, 1, 255] = [0, 1, 255]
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
const [griffins, archers]: [number, number] = [2, 3]
const freeHex = 116
const journalLength = 60
const duels: [DuelLayout, DuelLayout] = [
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

function installMap(game: string): void {
  const skilled = (skill: string) => [
    { skill: `core:${skill}`, level: 'expert' },
  ]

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
  const seats = { red: 'PlayerOrAI', blue: 'PlayerOrAI' }
  writeFileSync(
    path.join(game, 'Maps/duels.vmap'),
    buildServicesMap('Duels', objects, [], seats),
  )
}

const give = (
  battle: number,
  side: number,
  action: number,
  { unit = noUnit, spell, targets }: BattleSelection = {},
): BattleOrder => orders.battle({ battle, side, unit, action, spell, targets })

const cast = (
  battle: number,
  side: number,
  spell: string,
  unit: number,
): BattleOrder =>
  give(battle, side, actions.spell, {
    spell: `core:${spell}`,
    targets: [[unit, noUnit]],
  })

async function refused(
  seat: BattleSeat,
  order: BattleOrder,
  label: string,
  player?: number,
): Promise<void> {
  assert.equal(await seat.ask(order, player), false, label)
}

async function accepted(
  seat: BattleSeat,
  order: BattleOrder,
  label: string,
): Promise<void> {
  assert.equal(await seat.ask(order), true, label)
}

async function defendOnce(
  seat: BattleSeat,
  battle: number,
  side: number,
): Promise<number[]> {
  const played: number[] = []
  for (const unit of units)
    if (await seat.ask(give(battle, side, actions.defend, { unit })))
      played.push(unit)

  return played
}

async function untilTurnOf(
  match: BattleMatch,
  battle: number,
  color: number,
): Promise<number[]> {
  const other = color === red ? blue : red
  const played: number[] = []
  let last: number[]
  do {
    last = await defendOnce(match[other], battle, other)
    played.push(...last)
  } while (last.length > 0)

  return played
}

async function checkTactics(match: BattleMatch, battle: number): Promise<void> {
  const host = match[red]
  const move: BattleSelection = {
    unit: griffins,
    targets: [[undefined, freeHex]],
  }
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

async function checkSides(match: BattleMatch, battle: number): Promise<void> {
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

async function checkHypnosis(
  match: BattleMatch,
  battle: number,
): Promise<void> {
  const [host, guest] = [match[red], match[blue]]
  await accepted(host, cast(battle, red, 'hypnotize', archers), 'Own spell')

  const order: (side: number) => BattleOrder = (side) =>
    give(battle, side, actions.defend, { unit: archers })

  for (const round of rounds) {
    await defendOnce(guest, battle, blue)
    await refused(guest, order(blue), `Hypnotized in round ${round}`)
    if (await host.ask(order(blue))) return

    await defendOnce(host, battle, red)
  }

  throw new Error('The hypnotized troop never obeyed')
}

async function closeBattle(match: BattleMatch): Promise<void> {
  for (const seat of [match[red], match[blue]])
    for (const dialog of dialogs) await seat.ask(orders.answer(dialog, 0))
}

const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER)
try {
  installMap(engine.game)
  await engine.start({
    scenario: 'MAPS/duels',
    factions: [null, null],
    seats: [red, blue],
  })
  const match: BattleMatch = [sitDown(engine, red), sitDown(engine, blue)]
  for (const seat of match) await accepted(seat, orders.ready(), 'The map')

  const attack = ({ row, defender }: DuelLayout, hero: number) =>
    accepted(match[red], orders.move(hero, [defender, row]), 'The attack')

  await attack(duels[0], 0)
  await checkTactics(match, 0)
  await checkSides(match, 0)
  await checkHypnosis(match, 0)
  await untilTurnOf(match, 0, blue)
  await accepted(match[blue], give(0, blue, actions.retreat), 'Own retreat')
  await closeBattle(match)
  await attack(duels[1], 2)
  await untilTurnOf(match, 1, red)
  await accepted(match[red], give(1, red, actions.surrender), 'Own surrender')
  for (const seat of match) seat.leave()

  console.log('PASS each battle order comes from the player of that side')
} catch (error) {
  console.error(engine.journal.slice(-journalLength).join('\n'))
  throw error
} finally {
  await engine.stop()
  engine.remove()
}
