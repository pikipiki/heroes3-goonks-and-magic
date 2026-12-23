import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { changeTypes, requests } from './native-match-messages.mjs'
import { markets, offers, orders } from './native-match-orders.mjs'
import { sitDown } from './native-match-seat.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'

const objects = Array.from({ length: 1200 }, (empty, index) => index)
const altars = [60, 211]
const [wood, gold] = [0, 6]
const guestColor = 1
const villageHall = 10
const castles = [
  'castle',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
]
const [backpack, spellbook] = [19, 17]
const wornSlots = Array.from({ length: 13 }, (empty, index) => index)
const costume = 0
const rulesMap = 'MAPS/M_onemustfall'
const artifactMaps = [
  'MAPS/S_Jesus vs Satan',
  'MAPS/S_islandruler',
  'MAPS/XL_gralqual',
]

function lendFromTheHall(game) {
  const file = path.join(game, 'Mods/goonk/Content/config/faction.json')
  const factions = JSON.parse(readFileSync(file, 'utf8'))
  const villageHall = { type: 'bank', marketModes: ['resource-player'] }
  const lender = { town: { buildings: { villageHall } } }
  for (const castle of castles) factions[`core:${castle}`] = lender
  Object.assign(factions.goonk.town.buildings.villageHall, villageHall)
  writeFileSync(file, JSON.stringify(factions))
}
const unknownResources = [99, -5]
const giveAway = (market, resource) =>
  orders.trade({
    market,
    mode: markets.players,
    sold: [offers.resource, [resource]],
    bought: [offers.second, [guestColor]],
    amounts: [1],
  })

async function startMatch(engine, scenario) {
  await engine.stop()
  rmSync(engine.checkpoint, { force: true })
  await engine.start({ scenario, factions: [null, null], seats: [0, 1] })
  return [sitDown(engine, 0), sitDown(engine, 1)]
}

async function accepted(seat, targets, request) {
  const found = []
  for (const target of targets)
    if (await seat.ask(request(target))) found.push(target)
  return found
}

const heroesOf = (seat) => accepted(seat, objects, requests.looseFormation)
const townsOf = (seat) =>
  accepted(seat, objects, (town) => requests.townName(town, 'Home'))

async function checkBank(host, town) {
  const loan = requests.visitBuilding(town, villageHall)
  const first = await host.follow(loan)
  assert.ok(first.accepted && first.changes.includes(changeTypes.resources))
  const second = await host.follow(loan)
  assert.equal(second.accepted, false, 'One loan at a time')
  assert.ok(!second.changes.includes(changeTypes.resources))
}

async function checkExchanges(host, heroes, towns) {
  const own = new Set([...heroes, ...towns])
  const swapped = await accepted(host, objects, (army) =>
    requests.swapStacks(army),
  )
  const foreign = swapped.filter((army) => !own.has(army))
  assert.ok(swapped.includes(heroes[0]), 'Its own army')
  assert.deepEqual(foreign, [], 'No army of the map')
  const altarsReached = await accepted(host, altars, (altar) =>
    requests.giveBackpack(heroes[0], altar),
  )
  assert.deepEqual(altarsReached, [], 'The hero is not at the altar')
  const sale = requests.tradeResource(towns[0], -1, [wood, gold], 1)
  assert.equal(await host.ask(sale), false, 'Not offered by this market')
  const allowed = giveAway(towns[0], wood)
  assert.equal(await host.ask(allowed), true, 'A gift to the other player')
  for (const resource of unknownResources) {
    const gift = giveAway(towns[0], resource)
    assert.equal(await host.ask(gift), false, 'No such resource')
  }
}

async function checkVote(host, guest) {
  await host.ask(requests.chat('!vote simturns allow 7'))
  await guest.ask(requests.chat('!vote yes'))
  assert.equal(await host.ask(requests.endTurn()), true)
  assert.equal(await guest.ask(requests.endTurn()), true)
  assert.equal(await guest.ask(requests.endTurn()), false, 'One turn each')
  assert.equal(await host.ask(requests.endTurn()), true)
}

async function findWornArtifact(engine) {
  for (const scenario of artifactMaps) {
    const [host] = await startMatch(engine, scenario)
    const [hero] = await heroesOf(host)
    await host.ask(requests.giveBackpack(hero, hero))
    const taken = await accepted(host, wornSlots, (worn) =>
      requests.moveArtifact(hero, worn, backpack),
    )
    const slot = taken.at(-1)
    if (slot !== undefined) return { host, hero, slot }
    host.leave()
  }
  throw new Error('No hero starts with an artifact')
}

async function checkCostume({ host, hero, slot }) {
  assert.notEqual(slot, spellbook)
  const putOn = requests.moveArtifact(hero, backpack, slot)
  assert.equal(await host.ask(putOn), true)
  assert.equal(await host.ask(requests.saveCostume(hero, costume)), true)
  const takeOff = requests.moveArtifact(hero, slot, backpack)
  const wear = requests.wearCostume(hero, costume)
  assert.equal(await host.ask(takeOff), true)
  const worn = await host.follow(wear)
  assert.ok(worn.accepted && worn.changes.includes(changeTypes.artifacts))
  assert.equal(await host.ask(takeOff), true)
  assert.equal(await host.ask(requests.endTurn()), true)
  assert.equal(await host.ask(putOn), false)
  assert.equal(await host.ask(wear), false, 'Only during its turn')
  host.leave()
}

const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER)
try {
  lendFromTheHall(engine.game)
  const [host, guest] = await startMatch(engine, rulesMap)
  const [heroes, towns] = [await heroesOf(host), await townsOf(host)]
  await checkBank(host, towns[0])
  await checkExchanges(host, heroes, towns)
  await checkVote(host, guest)
  host.leave()
  guest.leave()
  await checkCostume(await findWornArtifact(engine))
  console.log('PASS hosted matches keep the rules of the game')
} finally {
  await engine.stop()
  engine.remove()
}
