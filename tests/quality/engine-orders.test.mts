import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { armyOrders, exchangeOrders } from '../../web/engine/army-orders.mjs'
import {
  battleOrders,
  spellbookOrders,
} from '../../web/engine/battle-orders.mjs'
import {
  campaignOrders,
  gameOrders,
  lobbyOrders,
  mapOrders,
  onlineOrders,
  windowOrders,
} from '../../web/engine/game-orders.mjs'
import { heroOrders, progressionOrders } from '../../web/engine/hero-orders.mjs'
import { orderCodes } from '../../web/engine/order-codes.mjs'
import {
  creatureOrders,
  marketOrders,
  recruitmentOrders,
  tavernOrders,
  townOrders,
} from '../../web/engine/town-orders.mjs'

import type {
  OrderCase,
  OrderKey,
  Action,
  Arguments,
} from './engine-orders.test.types.mts'

const from = { armyId: 7, slot: 1 }
const target = { armyId: 8, slot: 3 }
const move = { side: 1, slot: 4, targetSlot: 5 }
const henchman = { action: 2, slot: 3, creature: 40, revision: 6 }
const equipment = { slot: 1, backpackSlot: 20, itemId: 9, equipped: -1 }
const cave = { operation: 2, selection: 3, option: 4 }
const offer = { give: 6, receive: 0, lots: 2, price: 250, amount: 1 }

const orders: OrderCase[] = [
  ['cancel', windowOrders.cancel, [], [0]],
  ['confirm', windowOrders.confirm, [], [1]],
  ['new game', gameOrders.openNewGame, [2], [20, 2]],
  ['new standard game', gameOrders.openNewGame, [], [20, 0]],
  ['campaigns', gameOrders.openCampaigns, [], [47]],
  ['start', gameOrders.startGame, [], [22]],
  ['saved games', gameOrders.openSavedGames, [], [23]],
  ['choose save', gameOrders.chooseSave, [4], [27, 4]],
  ['save', gameOrders.save, [9], [34, 9]],
  ['leave', gameOrders.leaveGame, [], [71]],
  ['cheat', gameOrders.useCheat, [3], [29, 3]],
  ['mute', gameOrders.setSoundMuted, [true], [28, 1]],
  ['unmute', gameOrders.setSoundMuted, [false], [28, 0]],
  ['sound sample', gameOrders.playSoundSample, [], [28, 0, 1]],
  ['speed', gameOrders.setMovementSpeed, [50, true], [46, 50, 1]],
  ['map', lobbyOrders.chooseMap, [12], [24, 12]],
  ['random map', lobbyOrders.setRandomMap, [[4, 2, 1]], [48, 4, 2, 1]],
  ['difficulty', lobbyOrders.setDifficulty, [3], [25, 3]],
  ['town', lobbyOrders.chooseTown, [-1], [37, -1]],
  ['player town', lobbyOrders.setPlayerTown, [2, 5], [57, 2, 5]],
  ['player income', lobbyOrders.setPlayerIncome, [2, 150], [1210, 2, 150]],
  ['rule', lobbyOrders.setWogRule, [73, 4], [109, 73, 4]],
  ['online lobby', onlineOrders.open, [], [75]],
  ['close login', onlineOrders.closeLogin, [], [76]],
  ['create room', onlineOrders.createRoom, [], [81]],
  ['online save', onlineOrders.chooseSave, [], [80]],
  ['turn limit', onlineOrders.setTurnLimit, [10], [79, 10]],
  ['cheats', onlineOrders.allowCheats, [true], [97, 1]],
  ['campaign', campaignOrders.choose, [3], [52, 3]],
  ['scenario', campaignOrders.chooseScenario, [2], [65, 2]],
  ['bonus', campaignOrders.chooseBonus, [1], [66, 1]],
  ['campaign difficulty', campaignOrders.setDifficulty, [4], [69, 4]],
  ['skip scene', campaignOrders.skipScene, [], [68]],
  ['start campaign', campaignOrders.start, [], [67]],
  ['move hero', mapOrders.moveHero, [], [2]],
  ['end turn', mapOrders.endTurn, [], [3]],
  ['select hero', mapOrders.selectHero, [1], [4, 1]],
  ['open town', mapOrders.openTown, [1], [5, 1]],
  ['centre on hero', mapOrders.centerOnHero, [], [6]],
  ['centre on town', mapOrders.centerOnTown, [1], [56, 1]],
  ['leave world view', mapOrders.leaveWorldView, [], [87]],
  ['meet hero', mapOrders.meetHero, [20], [91, 20]],
  ['save window', mapOrders.openSaveWindow, [], [7]],
  ['hero spell', battleOrders.castHeroSpell, [], [14, 0]],
  ['creature ability', battleOrders.castCreatureAbility, [], [14, 1]],
  ['act on hex', battleOrders.actOnHex, [42], [14, 4, 42]],
  ['retreat', battleOrders.retreat, [], [38]],
  ['end tactics', battleOrders.endTactics, [], [35]],
  ['next stack', battleOrders.selectNextTacticsStack, [], [36]],
  ['inspect stack', battleOrders.inspectStack, [3], [114, 3]],
  ['stop aiming', battleOrders.stopAiming, [], [14, 2]],
  ['auto combat', battleOrders.setAutoCombat, [false], [44, 0]],
  ['spell', spellbookOrders.selectSpell, [15], [49, 15]],
  ['page', spellbookOrders.turnPage, [-1], [50, -1]],
  ['school', spellbookOrders.chooseSchool, [2], [51, 2]],
  ['spell context', spellbookOrders.chooseContext, [1], [70, 1]],
  ['open hero', heroOrders.open, [], [55]],
  ['close hero', heroOrders.close, [], [63]],
  ['commander', heroOrders.openCommander, [], [85]],
  ['artifact', heroOrders.pressArtifact, [17], [62, 17]],
  ['return artifact', heroOrders.returnHeldArtifact, [], [64]],
  ['combine', heroOrders.combineArtifact, [7, 19, 130], [111, 7, 19, 130]],
  ['refresh', heroOrders.refreshArtifacts, [7], [102, 7]],
  ['spy', heroOrders.spy, [7], [124, 7]],
  ['machine', heroOrders.setWarMachine, [7, 4, 1], [117, 7, 4, 1]],
  [
    'henchman',
    heroOrders.commandHenchman,
    [7, henchman],
    [112, 7, 2, 3, 40, 6],
  ],
  ['equip', heroOrders.equipTroop, [7, equipment], [101, 7, 1, 20, 9, -1]],
  ['improve artifact', heroOrders.improveArtifact, [3, 1, 6], [1200, 3, 1, 6]],
  ['mithril panel', heroOrders.showMithrilPanel, [true], [1201, 1]],
  ['inspect troop', armyOrders.inspectTroop, [7, 1], [41, 7, 1]],
  ['move troop', armyOrders.moveTroop, [from, target], [10, 7, 1, 8, 3, 0]],
  ['split', armyOrders.splitTroop, [from, target, 9], [11, 7, 1, 8, 3, 9]],
  ['swap armies', armyOrders.swapArmies, [1, 2], [58, 1, 2]],
  ['dismiss', armyOrders.dismissTroop, [from, 40, 12], [113, 7, 1, 40, 12]],
  [
    'deploy troop',
    armyOrders.deployTroop,
    [{ heroId: 7, slot: 1, count: 4, direction: 6, takeBack: true }],
    [110, 7, 1, 4, 6, 1],
  ],
  ['quote', armyOrders.quoteUpgrade, [7], [121, 7]],
  ['upgrade army', armyOrders.upgradeArmy, [7, 99], [122, 7, 99]],
  ['finish exchange', exchangeOrders.finish, [], [93]],
  [
    'give artifact',
    exchangeOrders.moveArtifact,
    [move, 9, -1],
    [92, 1, 4, 5, 9, -1],
  ],
  ['give troop', exchangeOrders.moveTroop, [move, 6, 40], [94, 1, 4, 5, 6, 40]],
  ['commander skill', progressionOrders.selectCommanderSkill, [2], [96, 2]],
  ['progression', progressionOrders.select, [1, 33], [98, 1, 33]],
  ['confirm progression', progressionOrders.confirm, [1, 33], [99, 1, 33]],
  ['cancel progression', progressionOrders.cancel, [33], [100, 0, 33]],
  ['construct', townOrders.construct, [5], [8, 5]],
  ['open building', townOrders.openBuilding, [5], [39, 5]],
  ['open fort', townOrders.openFort, [], [54]],
  ['hire commander', townOrders.hireCommander, [], [123]],
  ['open dwelling', townOrders.openDwelling, [7], [30, 7]],
  ['improve building', townOrders.improveBuilding, [5], [116, 5]],
  ['machine fleet', townOrders.buyMachineFleet, [], [118]],
  ['cave', townOrders.useCaveBuilder, [7, 3, cave], [103, 7, 3, 2, 3, 4]],
  ['recruit amount', recruitmentOrders.setAmount, [4], [31, 4]],
  ['confirm recruitment', recruitmentOrders.confirm, [], [32]],
  ['weekly recruits', recruitmentOrders.showWeekly, [true], [88, 1]],
  ['close recruitment', recruitmentOrders.close, [], [33]],
  ['recruit all', recruitmentOrders.recruitAll, [], [53]],
  ['fort creature', recruitmentOrders.selectCreature, [2, 40], [60, 2, 40]],
  ['recruit', recruitmentOrders.recruitCreatures, [2, 40, 9], [61, 2, 40, 9]],
  ['inspect creature', creatureOrders.inspect, [40], [42, 40]],
  ['close creature', creatureOrders.close, [], [43]],
  ['upgrade', creatureOrders.upgrade, [41], [59, 41]],
  ['close tavern', tavernOrders.close, [], [40]],
  ['tavern hero', tavernOrders.inspectHero, [1], [72, 1]],
  ['recruit hero', tavernOrders.recruitHero, [1, 88], [86, 1, 88]],
  ['close market', marketOrders.close, [], [74]],
  ['trade', marketOrders.trade, [offer], [73, 6, 0, 2, 250, 1]],
  ['borrow', marketOrders.borrow, [6, 500], [115, 6, 500]],
]

it.each(orders)(
  'sends the order "%s"',
  <Key extends OrderKey>(
    _name: string,
    order: Action<Key>,
    values: Arguments[Key],
    expected: number[],
  ): void => {
    const sent: (number | null)[][] = []

    order((...message) => sent.push(message), ...values)

    expect(sent).toEqual([expected])
  },
)

it('names every order function in this list', () => {
  const groups = [
    armyOrders,
    battleOrders,
    campaignOrders,
    creatureOrders,
    exchangeOrders,
    gameOrders,
    heroOrders,
    lobbyOrders,
    mapOrders,
    marketOrders,
    onlineOrders,
    progressionOrders,
    recruitmentOrders,
    spellbookOrders,
    tavernOrders,
    townOrders,
    windowOrders,
  ]
  const known = new Set(orders.map(([, order]) => order))

  for (const group of groups)
    for (const order of Object.values(group)) expect(known).toContain(order)
})

it('uses only the codes read by the engine', () => {
  const bridge = readFileSync(
    new URL('../../work/vcmi-wasm/client/MobileBridge.cpp', import.meta.url),
    'utf8',
  )
  const body = bridge.slice(bridge.indexOf('vcmiMobileCommand('))
  const read = new Set(
    [...body.matchAll(/action ?== ?(\d+)/g)].map(([, code]) => Number(code)),
  )
  const codes = Object.values(orderCodes)

  expect(new Set(codes).size).toBe(codes.length)
  expect(codes.filter((code) => !read.has(code))).toEqual([])
})
