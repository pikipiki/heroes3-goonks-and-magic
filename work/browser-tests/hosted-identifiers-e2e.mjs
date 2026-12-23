import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { requests } from './native-match-messages.mjs'
import { markets, offers, orders } from './native-match-orders.mjs'
import { sitDown } from './native-match-seat.mjs'
import { openNativeMatchServer } from './native-match-server.mjs'
import {
  buildServicesMap,
  place,
  placeHero,
  placeTown,
  troops,
} from './native-services-map.mjs'

const [townHero, fieldHero, town, altar] = [0, 1, 2, 3]
const [wood, gold] = [0, 6]
const [hostColor, guestColor, unknownColor] = [0, 1, 77]
const unknownResources = [99, -5]
const [swap, merge, split] = [1, 2, 3]
const backpack = 19
const firstBanner = 21
const creatureSlot = 0
const bannerCarriers = [0, 1]
const emptySlot = 5
const [walk, defend] = [5, 7]
const attacker = 0
const [unknownUnit, unknownHex] = [9999, 5000]
const nowhere = -1
const altarTile = [16, 12]
const besideMonster = [15, 12]
const dialogs = Array.from({ length: 30 }, (empty, index) => index)
const units = Array.from({ length: 8 }, (empty, index) => index)
const [knownChoice, unknownChoice] = [1, 99]
const castleHeroes = Object.keys(
  JSON.parse(
    readFileSync(
      new URL('../vcmi-wasm/config/heroes/castle.json', import.meta.url),
      'utf8',
    ),
  ),
)
const banners = ['goonk:assaultBanner', 'goonk:guardianBanner']
const offerings = {
  artifacts: { backpack: ['core:centaurAxe', 'core:shieldOfTheDwarvenLords'] },
}

function installMap(game) {
  const file = path.join(game, 'Mods/goonk/Content/config/faction.json')
  const factions = JSON.parse(readFileSync(file, 'utf8'))
  factions['core:castle'] = {
    town: {
      buildings: { villageHall: { marketModes: ['artifact-experience'] } },
    },
  }
  writeFileSync(file, JSON.stringify(factions))
  const objects = [
    placeHero('christian', [8, 9], {
      army: troops(['pikeman', 20], ['pikeman', 5], ['archer', 10]),
      artifacts: { backpack: [...offerings.artifacts.backpack, ...banners] },
    }),
    placeHero('orrin', besideMonster, {
      army: troops(['pikeman', 2000], ['archer', 10]),
      ...offerings,
    }),
    placeTown([
      'villageHall',
      'tavern',
      'fort',
      'marketplace',
      'dwellingLvl1',
      'dwellingUpLvl1',
    ]),
    place('altarOfSacrifice', 'core:object', altarTile),
    place('monster', 'core:pikeman', [14, 12], {
      amount: 5,
      character: 'savage',
      neverFlees: true,
    }),
  ]
  const seats = { red: 'PlayerOrAI', blue: 'PlayerOrAI' }
  writeFileSync(
    path.join(game, 'Maps/identifiers.vmap'),
    buildServicesMap('Identifiers', objects, [], seats),
  )
}

async function refused(match, request, label) {
  assert.equal(await match.host.ask(request), false, label)
  assert.equal(await match.guest.ask(orders.ready()), true, 'Still playing')
}

const granted = async ({ host }, request, label) =>
  assert.equal(await host.ask(request), true, label)

const trade = (mode, sold, wanted, amount) =>
  orders.trade({
    market: town,
    mode,
    sold: [offers.resource, [sold]],
    bought: wanted,
    amounts: [amount],
  })
const buy = (resource) => [offers.resource, [resource]]
const giveTo = (color) => [offers.second, [color]]

async function checkTrades(match) {
  for (const resource of unknownResources) {
    const sale = trade(markets.resources, resource, buy(gold), 1)
    await refused(match, sale, `Sold resource ${resource}`)
    const purchase = trade(markets.resources, wood, buy(resource), 1)
    await refused(match, purchase, `Bought resource ${resource}`)
    const gift = trade(markets.players, resource, giveTo(guestColor), 1)
    await refused(match, gift, `Given resource ${resource}`)
  }
  const lost = trade(markets.players, wood, giveTo(unknownColor), 1)
  await refused(match, lost, 'Unknown receiver')
  const gift = trade(markets.players, wood, giveTo(guestColor), 1)
  await granted(match, gift, 'A gift to the other player')
  const purchase = trade(markets.resources, gold, buy(wood), 2500)
  await granted(match, purchase, 'A purchase at the market')
}

async function checkBanners(match) {
  for (const troop of bannerCarriers) {
    const pack = [townHero, firstBanner]
    const banner = orders.moveArtifact(pack, [townHero, creatureSlot, troop])
    await granted(match, banner, 'A banner for the troop')
    const own = [townHero, troop]
    await granted(match, orders.arrange(swap, own, [town, troop]), 'To town')
  }
  const [first, second] = bannerCarriers.map((troop) => [town, troop])
  await granted(match, orders.arrange(merge, first, second), 'Two banners')
  const part = orders.arrange(split, second, [townHero, 0], 20)
  await granted(match, part, 'A part joins the hero')
  const rest = orders.arrange(swap, second, [townHero, 1])
  await granted(match, rest, 'The rest follows')
}

async function checkArmies(match) {
  const [first, second] = [
    [townHero, 0],
    [townHero, 1],
  ]
  await refused(match, orders.arrange(merge, first, first), 'Merge with itself')
  await refused(match, orders.arrange(split, first, first, 40), 'Split on it')
  await granted(match, orders.arrange(merge, first, second), 'Two stacks')
  const upgradeTo = (creature) => orders.upgrade(townHero, 1, creature)
  await refused(match, upgradeTo('core:archer'), 'Not an upgrade')
  await granted(match, upgradeTo('core:halberdier'), 'The upgrade')
  for (const hero of castleHeroes)
    await refused(match, orders.hire(`core:${hero}`, altar), 'No tavern here')
}

async function useAltar(match, hero, holder, label) {
  const [own, offered] = [
    [hero, backpack],
    [holder, backpack],
  ]
  await granted(match, orders.moveArtifact(own, offered), `${label}: given`)
  await granted(match, orders.moveArtifact(offered, own), `${label}: back`)
}

async function answerDialog({ host }, choice) {
  for (const dialog of dialogs)
    if (await host.ask(orders.answer(dialog, choice))) return true
  return false
}

const sacrifice = (market, hero, mode, sold, amounts) =>
  orders.trade({ market, hero, mode, sold, amounts })

async function checkAltars(match) {
  await useAltar(match, townHero, town, 'Visiting hero')
  await granted(match, orders.garrison(town), 'Into the garrison')
  await useAltar(match, townHero, town, 'Garrisoned hero')
  await granted(match, orders.garrison(town), 'Out of the garrison')
  await granted(match, orders.move(fieldHero, altarTile), 'To the altar')
  await useAltar(match, fieldHero, altar, 'Hero on the map')
  const nobody = [offers.second, [emptySlot]]
  const { creatureExperience, artifactExperience } = markets
  await refused(
    match,
    sacrifice(altar, fieldHero, creatureExperience, nobody, [0]),
    'No creature there',
  )
  assert.equal(await answerDialog(match, 0), true, 'The altar closes')
  const deposit = orders.moveArtifact([townHero, backpack], [town, backpack])
  await granted(match, deposit, 'An offering')
  const twice = [offers.third, [0, 0]]
  await refused(
    match,
    sacrifice(town, townHero, artifactExperience, twice, []),
    'One artifact once',
  )
}

async function checkLevelUp(match) {
  assert.equal(await answerDialog(match, unknownChoice), false, 'Not a choice')
  assert.equal(await answerDialog(match), false, 'A choice is needed')
  assert.equal(await answerDialog(match, knownChoice), true, 'The new skill')
  while (await answerDialog(match, knownChoice));
}

async function checkBattle(match) {
  await granted(match, orders.move(fieldHero, besideMonster), 'To the fight')
  const act = (unit, action, targets) =>
    orders.battle({ battle: 0, side: attacker, unit, action, targets })
  const aims = [
    [unknownUnit, nowhere],
    [undefined, unknownHex],
  ]
  for (const unit of units)
    for (const aim of aims)
      await refused(match, act(unit, walk, [aim]), 'No such target')
  const answers = []
  for (const unit of units)
    answers.push(await match.host.ask(act(unit, defend, [])))
  assert.ok(answers.includes(true), 'The troop to play still obeys')
}

const engine = openNativeMatchServer(process.env.GOONK_MATCH_SERVER)
try {
  installMap(engine.game)
  await engine.start({
    scenario: 'MAPS/identifiers',
    factions: [null, null],
    seats: [hostColor, guestColor],
  })
  const match = {
    host: sitDown(engine, hostColor),
    guest: sitDown(engine, guestColor),
  }
  await granted(match, orders.ready(), 'The map is shown')
  await granted(match, requests.looseFormation(townHero), 'The town hero')
  await checkTrades(match)
  await checkBanners(match)
  await checkArmies(match)
  await checkAltars(match)
  await checkLevelUp(match)
  await checkBattle(match)
  match.host.leave()
  match.guest.leave()
  console.log('PASS unknown names in a request are refused, altars still work')
} finally {
  await engine.stop()
  engine.remove()
}
