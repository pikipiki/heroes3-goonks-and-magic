import { createHash } from 'node:crypto'
import typescript from 'typescript'

import { orderCodes } from '../../src/browser/engine/order-codes.mts'

import { machineLayout } from './migration-machine-layout.mts'
import { progressionOrders } from './migration-class-priorities.mts'

import type { Node, NumericLiteral } from 'typescript'

const BATTLE_REPLAY = 'work/browser-tests/battle-replay-native-e2e.mts'
const QUICK_BATTLE = 'work/browser-tests/quick-battle-steps.mts'
const LOCKED_SOURCES = new Map([
  [
    QUICK_BATTLE,
    'a91afbf2a88301b1438afe1c53ce8e20de28b878f97cd5f71c9142c7ee6bf5a2',
  ],
  [
    BATTLE_REPLAY,
    '3ce5b345d41ac56a3d2eca1014e41ea92c290c772ee1d41f210497825b34f492',
  ],
  [
    'work/browser-tests/henchman-banner-transfer.mts',
    '40912025b23fe656b23d82770e552f97ab81348ecd114372b577fb330459cb68',
  ],
  [
    'work/browser-tests/mobile-upgrade-e2e.mts',
    '59199e529e4538667106abcb54d9745732d1cdb40cc3d64f24295ee1abc4d722',
  ],
])
const WOG_CASE = /^work\/browser-tests\/wog-[a-z\d-]+-cases\.mts$/u
const IMPORT =
  "import { orderCodes } from '../../src/browser/engine/order-codes.mts'\n"
const NAMES = new Map<number, string>()
for (const [name, code] of Object.entries(orderCodes)) {
  NAMES.set(code, name)
}

function orderArgument(
  node: Node,
  replay: boolean,
): NumericLiteral | undefined {
  if (!typescript.isCallExpression(node) || node.questionDotToken) {
    return undefined
  }

  const callee = node.expression
  const expected = replay ? 'game.command' : 'command'
  if (callee.getText() !== expected) {
    return undefined
  }

  const [code] = node.arguments

  const numeric = code && typescript.isNumericLiteral(code)

  return numeric ? code : undefined
}

export function namedOrderDraft(
  source: string,
  target: string,
  candidate?: string,
): string {
  const unchanged = candidate !== undefined && !candidate.includes('orderCodes')
  const digest = LOCKED_SOURCES.get(target)
  const exactSource =
    digest !== undefined &&
    createHash('sha256').update(source).digest('hex') === digest
  const allowed = exactSource || WOG_CASE.test(target)
  if (!allowed || unchanged) {
    return source
  }

  if (source.includes('orderCodes') || source.includes('\\u')) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const argumentsFound: NumericLiteral[] = []

  function visit(node: Node): void {
    const gameCommand = target === BATTLE_REPLAY || target === QUICK_BATTLE
    const argument = orderArgument(node, gameCommand)
    if (argument) {
      argumentsFound.push(argument)
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  let result = source
  for (const argument of argumentsFound.reverse()) {
    const name = NAMES.get(Number(argument.text))
    if (name === undefined) {
      return source
    }

    const prefix = result.slice(0, argument.getStart(tree))
    const suffix = result.slice(argument.end)
    result = prefix + 'orderCodes.' + name + suffix
  }

  const ordered = result === source ? source : IMPORT + result

  return scenarioOrders(source, target, ordered)
}

const CASTLE = 'work/browser-tests/wog-castle-upgrade-cases.mts'
const WEEKS = 'work/browser-tests/wog-monster-weeks-cases.mts'
const MAGIC = 'work/browser-tests/wog-enhanced-secondary-magic-cases.mts'
const RESISTANCE =
  'assert.equal(target.magicResistance, orb ? 0 : active ? 100 : 70)'
const RESISTANCE_WITHOUT_ORB = [
  'const resistanceWithoutOrb = active ? 100 : 70',
  'assert.equal(target.magicResistance, orb ? 0 : resistanceWithoutOrb)',
].join('\n')
const EXPLORATION =
  'work/browser-tests/wog-enhanced-secondary-adventure-cases.mts'
const COMMANDER = 'work/browser-tests/wog-commander-artifacts-cases.mts'
const RANK = "return ['Basic', 'Advanced', 'Expert'].indexOf(mastery) + 1"
const RANK_LIST =
  "const ranks = ['Basic', 'Advanced', 'Expert']\nreturn ranks.indexOf(mastery) + 1"
const ADVANCED = 'work/browser-tests/wog-final-advanced-cases.mts'
const DAMAGE_CHECK = `({ stackId, count }) =>
        goonkMobileState.canAct &&
        goonkMobileState.battleUnits?.find((unit) => unit.stackId === stackId)
          ?.count < count`
const PRESENT_TARGET = `({ stackId, count }) => {
  const ready = goonkMobileState.canAct
  if (!ready) {
    return ready
  }

  const remaining = goonkMobileState.battleUnits?.find(
    (unit) => unit.stackId === stackId,
  )?.count

  return remaining !== undefined && remaining < count
}`
const PROGRESSION =
  'work/browser-tests/wog-advanced-class-progression-cases.mts'
const MACHINES = 'work/browser-tests/wog-machine-participation-cases.mts'
const ORIGINAL_SCENARIOS = new Map([
  [
    MACHINES,
    '8f40e8a314c227fdc22b8df6a02b175d9ff7b7751c97b68b507df59f00bc1eea',
  ],
  [
    PROGRESSION,
    '887a5bd377f73459d652092540bd7ef2928097783efb6203062c2d17b8afe53a',
  ],
  [
    ADVANCED,
    'd6b181e0d00c2d48d0a104ba2936c722794cd2d10b312cef88b7bed71e2b02b5',
  ],
  [
    COMMANDER,
    'a8bfd174089fbb75e59ee1918353c3e61f3a9cd13175547a54aee143a89bbae3',
  ],
  [
    EXPLORATION,
    '5b2ec3d4849d822b9aaffd6fefc79d3d63b7aadffda070c8eb3068fbe8c5c396',
  ],
  [MAGIC, '2b3c6102ca487eb7c81793728e59d6fa96792f0c4a4b818753085af96dc45dd4'],
  [CASTLE, 'c2747bda2ada933dc5212b8695c948113cec97960b2ffbb7e4028324b9e61ac7'],
  [WEEKS, 'ee24efa8e4fd5a51f969036d57025e22c5dc953a41508bc33f85b235ec4433d6'],
])
const DIALOG = [
  'await page().evaluate(() => {',
  "      if (goonkMobileState.mode === 'dialog')",
  '        Module._vcmiMobileCommand(1, 0, 0, 0, 0, 0)',
  '    })',
].join('\n')
const CONFIRM_DIALOG = [
  'await page().evaluate((confirmOrder) => {',
  'const frame = globalThis.goonkMobileState',
  "if (frame === undefined) { throw new Error('Missing game state') }",
  "if (frame.mode === 'dialog') {",
  'const engine = globalThis.Module',
  "if (engine?._vcmiMobileCommand === undefined) { throw new Error('Missing engine command') }",
  'engine._vcmiMobileCommand(confirmOrder, 0, 0, 0, 0, 0)',
  '}',
  '}, orderCodes.confirm)',
].join('\n')
const REQUIRED =
  "import { required } from '../../src/browser/required-value.mts'\n"
const LOOKUP =
  '(await state()).buildings.find((item) => item.id === buildingId)'
const CASTLE_READS: readonly [string, string][] = [
  [LOOKUP, 'required(' + LOOKUP + ", 'building')"],
  ['hall.improvement.', 'improvement(hall).'],
  ['dwelling.improvement.', 'improvement(dwelling).'],
  ['(await building(37)).improvement.', 'improvement(await building(37)).'],
  [
    'export async function testCastleUpgrades',
    "function improvement(building) { return required(building.improvement,'building improvement') }\nexport async function testCastleUpgrades",
  ],
]

function scenarioOrders(
  source: string,
  target: string,
  ordered: string,
): string {
  const digest = ORIGINAL_SCENARIOS.get(target)
  if (
    digest === undefined ||
    createHash('sha256').update(source).digest('hex') !== digest
  ) {
    return ordered
  }

  if (target === PROGRESSION) {
    return progressionOrders(ordered, DIALOG, CONFIRM_DIALOG)
  }

  if (target === MACHINES) {
    return machineLayout(ordered)
  }

  if (target === ADVANCED) {
    return ordered.replace(DAMAGE_CHECK, PRESENT_TARGET)
  }

  if (target === COMMANDER) {
    return ordered.replace(RANK, RANK_LIST)
  }

  if (target === EXPLORATION) {
    return explorationReadings(ordered)
  }

  if (target === MAGIC) {
    return ordered.replace(RESISTANCE, RESISTANCE_WITHOUT_ORB)
  }

  if (target === WEEKS) {
    return ordered.replace(DIALOG, CONFIRM_DIALOG)
  }

  let guarded = REQUIRED + ordered
  for (const [before, after] of CASTLE_READS) {
    guarded = guarded.replaceAll(before, after)
  }

  return guarded
}

const ESTATE_CHECK = 'assert.equal(dailyGold[1] - dailyGold[0], 75)'
const ESTATE_CALL = [
  'checkEstates(dailyGold, weeklyResources, recurringResources, report)',
  '}',
  'function checkEstates(dailyGold, weeklyResources, recurringResources, report) {',
  ESTATE_CHECK,
].join('\n')
const RESOURCE_READS = [
  'beforeWeek[index]',
  'beforeNextWeek[index]',
  'weeklyResources[0][index]',
  'weeklyResources[0]',
  'weeklyResources[1]',
  'dailyGold[1]',
  'dailyGold[0]',
]

function explorationReadings(ordered: string): string {
  const calendar = ordered.replace(DIALOG, CONFIRM_DIALOG)
  const separate = calendar.replace(ESTATE_CHECK, ESTATE_CALL)
  const skills = separate.replaceAll(
    'hero.skills.find(',
    'required(hero.skills.find(',
  )
  let result = skills.replaceAll(
    ').description',
    "), 'hero skill').description",
  )
  for (const access of RESOURCE_READS) {
    result = result.replaceAll(access, 'required(' + access + ", 'resource')")
  }

  return REQUIRED + result
}
