import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const root = resolve(import.meta.dirname, '../../..')
const reference = process.argv[2] ?? 'origin/main'
const rounds = Number(process.argv[3] ?? 20000)
const previousFolder = mkdtempSync(join(tmpdir(), 'ts-a-'))
const names = [
  'battle-phase',
  'battle-action',
  'battle-autocombat',
  'spell-targeting',
  'spell-schools',
  'spell-scroll',
  'mobile-layout',
  'battle-scene',
  'battle-siege',
  'army-transfer',
  'artifact-swap-return',
  'creature-power',
  'creature-preview-source',
  'hero-transition',
  'creature-exchange-advisor',
]
const git = (args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  })

mkdirSync(join(previousFolder, 'web'))
for (const name of [...names, 'creature-combat-profiles-data'])
  writeFileSync(
    join(previousFolder, 'web', `${name}.mjs`),
    git(['show', `${reference}:web/${name}.mjs`]),
  )

let seed = 20261222
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}
const pick = (values) => values[Math.floor(random() * values.length)]
const integer = (low, high) => low + Math.floor(random() * (high - low + 1))
const maybe = (make, odds = 0.8) => (random() < odds ? make() : undefined)
const list = (make, high) =>
  Array.from({ length: integer(0, high) }, (_item, index) => make(index))
const flag = () => pick([true, false, undefined, null, 0, 1, '', 'yes'])
const amount = () =>
  pick([
    integer(-5, 200),
    integer(0, 12),
    random() * 50,
    0,
    undefined,
    null,
    NaN,
    Infinity,
    '7',
    'abc',
  ])
const usual = () => integer(1, 60)
const point = () =>
  random() < 0.3
    ? { x: integer(-20, 820), y: integer(-20, 600) }
    : { x: integer(0, 240), y: integer(0, 160) }
const near = (places) => {
  const place = places?.length ? pick(places) : point()
  const [offsetX, offsetY] = pick([
    [0, 0],
    [16, 0],
    [0, 15],
    [17, 0],
    [9, 12],
    [22, 0],
    [0, 21],
  ])
  return { x: place.x + offsetX, y: place.y + offsetY }
}
const compact = (value) =>
  Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined),
  )

function canvas(log) {
  return new Proxy(
    {},
    {
      set: (_target, key, value) => {
        log.push(['set', key, value])
        return true
      },
      get:
        (_target, key) =>
        (...args) =>
          log.push([key, ...args]),
    },
  )
}

function outcome(action) {
  const log = []
  try {
    return { log, value: action(log) }
  } catch (error) {
    return { log, error: error.constructor.name }
  }
}

const phaseState = () =>
  compact({
    mode: pick(['battle', 'battle', 'battle', 'map', undefined]),
    round: pick([0, 1, 2, 3, -1, undefined, null, '2', NaN]),
    canAct: flag(),
    manualControl: flag(),
    autoCombat: pick([true, false, false, undefined, 1]),
    canAutoCombat: flag(),
    canQueueAutoCombat: flag(),
    tacticsMode: pick([true, false, undefined, 1]),
    canEndTactics: flag(),
    canUseMagic: flag(),
    canRetreat: flag(),
    spellTargeting: pick([true, true, false, undefined, 1]),
  })
const cell = (index) => ({
  ...point(),
  ...compact({
    hex: index,
    reachable: flag(),
    spellTarget: flag(),
    actionLabel: pick(['Attack', 'Attack', 'Move', '', null, undefined]),
    siegeTarget: flag(),
    siegeWall: pick([true, true, false, undefined]),
    wallPart: pick([0, 1, 2, 3, 4, 5, 6, 7, 7, undefined]),
    wallState: pick([-1, 0, 1, 2, 2, 2, undefined, null]),
    kind: pick([0, 1, 4, undefined]),
  }),
})
const battleUnit = () => ({
  ...point(),
  ...compact({
    id: integer(0, 4),
    stackId: pick([0, 1, 2, 3, undefined]),
    enemy: flag(),
    occupied: pick([undefined, null, [0, 1], [2], [99]]),
  }),
})
const battleState = () => ({
  ...phaseState(),
  ...compact({
    battleCells: pick([undefined, null, list(cell, 12), list(cell, 12)]),
    battleUnits: pick([undefined, null, list(battleUnit, 5)]),
    activeStack: pick([undefined, 0, 1, 2, 9]),
    activeUnit: pick([
      undefined,
      null,
      {},
      { id: 1 },
      { key: 'core:catapult' },
      { id: 2, key: 'core:cyclops' },
    ]),
    selectedSpell: pick([undefined, '', 'Bless']),
    creatureCanCast: flag(),
    creatureSpellName: pick([undefined, '', 'Cure']),
    creatureSpellTargeting: pick([undefined, false, true]),
    focus: pick([undefined, null, point()]),
  }),
})
const layout = () => ({
  x: integer(-10, 100),
  y: integer(-10, 100),
  w: integer(100, 800),
  h: integer(100, 600),
  scale: 0.2 + random() * 3,
  dx: integer(0, 90),
  dy: integer(0, 90),
})
const boxes = () =>
  list(() => {
    const { x, y } = point()
    return { left: x - 40, right: x + 40, top: y - 60, bottom: y + 20 }
  }, 3)

const bonusTypes = [
  'SHOOTER',
  'FLYING',
  'BLOCKS_RETALIATION',
  'ATTACKS_ALL_ADJACENT',
  'MIND_IMMUNITY',
  'CHARGE_IMMUNITY',
  'NO_MELEE_PENALTY',
  'ADDITIONAL_ATTACK',
  'CREATURE_SPELL_POWER',
  'SPECIFIC_SPELL_POWER',
  'SPELL_AFTER_ATTACK',
  'SPELL_AFTER_ATTACK',
  'SPELLCASTER',
  'CASTS',
  'GENERAL_DAMAGE_PREMY',
  'PERCENTAGE_DAMAGE_BOOST',
  'GENERAL_DAMAGE_REDUCTION',
  'ENEMY_DEFENCE_REDUCTION',
  'UNDEAD',
  'NON_LIVING',
  'NO_MORALE',
  'KING',
  'SIEGE_WEAPON',
  'OTHER',
]
const bonus = () =>
  compact({
    type: pick(bonusTypes),
    val: pick([1, 2, 3, 10, 25, 50, 150, -10, undefined, 'x', '4']),
    subtype: pick([
      undefined,
      'spell.magicArrow',
      'core:lightningBolt',
      'spell.slow',
      0,
      1,
      -1,
      '',
    ]),
    addInfo: pick([
      undefined,
      null,
      3,
      'ab',
      {},
      [1, 0],
      [2, 1, 4],
      [3, 2],
      [0, 0, 1],
      [9, 5],
    ]),
    effectRange: pick([
      undefined,
      undefined,
      'NO_LIMIT',
      'ONLY_MELEE_FIGHT',
      'ONLY_DISTANCE_FIGHT',
      'OTHER',
    ]),
    valueType: pick([undefined, undefined, 'BASE_NUMBER', 'PERCENT_TO_BASE']),
    limiters: pick([undefined, undefined, undefined, ['x']]),
    propagator: pick([undefined, undefined, undefined, 'ARMY']),
  })

const strikeSpell = () => ({
  type: 'SPELL_AFTER_ATTACK',
  val: pick([20, 40, 90, 150]),
  subtype: pick(['spell.magicArrow', 'core:lightningBolt', 'spell.slow']),
  addInfo: [integer(0, 4), pick([0, 1, 2]), pick([-1, 0, 1])],
})

function creatureMaker(profileKeys) {
  const traitSource = () =>
    compact({
      abilities: pick([
        undefined,
        null,
        list(bonus, 7),
        list(bonus, 7),
        [...list(bonus, 3), ...list(strikeSpell, 3)],
        { first: bonus(), second: null, third: bonus() },
      ]),
      meleeAttacks: pick([undefined, undefined, 2, 0, 'x']),
      rangedAttacks: pick([undefined, undefined, 2, 3]),
    })
  const nativeFlags = () =>
    compact({
      shooter: pick([undefined, true, false, 1]),
      flying: pick([undefined, true, false]),
      undead: pick([undefined, true, false]),
      nonLiving: pick([undefined, true, false]),
      noMorale: pick([undefined, false]),
      mindImmune: pick([undefined, true]),
    })
  return (index = 0) => {
    const wild = random() < 0.15
    const stat = wild ? amount : usual
    return compact({
      id: pick([undefined, integer(0, 30), 'unit' + integer(0, 30)]),
      slot: pick([undefined, null, index, index]),
      key: pick([
        undefined,
        '',
        pick(profileKeys),
        pick(profileKeys),
        pick(profileKeys).split(':').at(-1).toUpperCase(),
        'constructor',
      ]),
      name: random() < 0.95 ? 'Troupe ' + integer(0, 30) : pick(['', null]),
      count: wild ? amount() : integer(0, 90),
      attack: stat(),
      defense: stat(),
      damageMin: stat(),
      damageMax: stat(),
      health: stat(),
      currentHealth: maybe(stat, 0.3),
      speed: pick([undefined, stat(), integer(3, 15)]),
      morale: pick([undefined, integer(-4, 4), amount()]),
      shooter: pick([undefined, undefined, true, false, 1]),
      shots: maybe(stat, 0.4),
      remainingShots: maybe(() => integer(0, 5), 0.3),
      remainingCasts: maybe(() => integer(0, 5), 0.3),
      experienceRank: maybe(amount, 0.2),
      physicalDamageBonus: pick([
        ...Array(12).fill(undefined),
        stat(),
        -100,
        -250,
      ]),
      rangedDamageBonus: maybe(stat, 0.1),
      meleeDamageBonus: maybe(stat, 0.1),
      nativeFlags: pick([undefined, null, nativeFlags()]),
      combatTraits: pick([undefined, null, traitSource(), traitSource()]),
    })
  }
}

function clockwork(steps) {
  const log = []
  let now = 1000
  return {
    log,
    clock: () => now,
    play(controller, actions) {
      for (const step of steps) {
        now += step.wait
        try {
          log.push([step.name, actions[step.name](controller, step)])
        } catch (error) {
          log.push([step.name, 'throws', error.constructor.name])
        }
        const { pending } = controller
        log.push(
          pending && typeof pending === 'object' ? { ...pending } : pending,
        )
      }
      return log
    },
  }
}

const steps = (names_, make) =>
  Array.from({ length: 14 }, () => ({
    name: pick(names_),
    wait: pick([0, 0, 100, 400, 700, 2000, 4999, 5000, 5001, 6000]),
    ...make(),
  }))

function battleCases(modules) {
  const state = battleState()
  const target = pick([
    undefined,
    null,
    point(),
    near(state.battleCells),
    near(state.battleUnits),
  ])
  const width = integer(1, 1400)
  const height = integer(1, 1400)
  const view = pick([undefined, 'auto', 'close', 'wide'])
  const focus = pick([undefined, null, {}, point(), { x: 5 }])
  const area = layout()
  const units = list(battleUnit, 4)
  const occlusion = pick([undefined, boxes()])
  const scale = 0.3 + random() * 2
  const pieces = list(
    () => ({ index: pick([2, 3, 8]), w: usual() * 3, h: usual() * 3 }),
    4,
  )
  const atlas = pick([null, { name: 'atlas' }])
  const project = ({ x, y }) => ({ x: x * 0.7 + y * 0.1, y: y * 0.4 })
  const stringified = pick([
    '',
    ' ',
    '{}',
    '[]',
    'null',
    '5',
    '"text"',
    '{bad',
    '{"video":null,"battle":"abc","gameTweaks":[1,2]}',
    '{"video":{"resolution":{"width":5,"scaling":7},"keep":1},"other":2}',
    '{"video":"ab","battle":{"cellBorders":true,"mine":1},"gameTweaks":4}',
    '{"video":{"resolution":"xy","__proto__":{"a":1}}}',
  ])
  const exists = random() < 0.5
  const missing = random() < 0.2
  const cases = {
    capabilities: ({ phase }) => phase.battleCapabilities(state),
    team: ({ phase }) => phase.battleTeamCapabilities(state),
    action: ({ action }) => action.contextualBattleAction(state, target),
    cancel: ({ targeting }) => targeting.canCancelSpell(state),
    cell: ({ targeting }) => targeting.spellTargetCell(state, target),
    fit: ({ scene }) => scene.fitNativeBattle(width, height, focus, view),
    close: ({ scene }) => scene.nativeBattleClose(width, height, view),
    focus: ({ scene }) => scene.battleFocus(state, focus, target),
    range: ({ scene }, log) =>
      scene.paintMovementRange(
        canvas(log),
        state.battleCells,
        area,
        units,
        occlusion,
      ),
    grid: ({ scene }, log) =>
      scene.paintBattleGrid(
        canvas(log),
        state.battleCells,
        area,
        units,
        occlusion,
      ),
    unit: ({ scene }, log) =>
      scene.drawUnit(
        canvas(log),
        { stackId: width % 3 },
        atlas,
        new Map([[1, width % 40]]),
        width,
        height,
        scale * 40,
      ),
    settings: ({ scene }, log) =>
      scene.configureMobileBattle(
        {
          readFile: (path, options) => {
            log.push(['read', path, options])
            if (missing) throw new RangeError('missing')
            return stringified
          },
          analyzePath: (path) => {
            log.push(['analyze', path])
            return { exists }
          },
          writeFile: (...args) => log.push(['write', ...args]),
        },
        width % 9,
      ),
    targets: ({ siege }) => siege.siegeTargets(state),
    picker: ({ siege }) => siege.siegePickerTargets(state, units),
    allies: ({ siege }) =>
      siege.siegePickerTargets(state, units, { allies: width % 2 === 0 }),
    crosshair: ({ siege }, log) =>
      siege.paintSiegeTargets(canvas(log), state, project),
    fortifications: ({ siege }, log) =>
      siege.paintVerticalFortifications(
        canvas(log),
        state,
        project,
        scale,
        atlas,
        pieces,
      ),
  }
  return compareAll(cases, modules)
}

function layoutCases(modules) {
  const width = pick([integer(1, 1500), 0, NaN])
  const height = integer(1, 1500)
  const focus = pick([undefined, null, {}, point(), { y: 3, x: null }])
  const region = { x: 0, y: 5, w: usual() * 10, h: usual() * 10 }
  const area = layout()
  const unit = {
    count: integer(0, 40),
    cost: pick([undefined, null, [0, 5, 20]]),
  }
  const resources = pick([undefined, [1, 100, 300], [9, 7], []])
  const state = pick([integer(-1, 12), undefined, null, '5', 'toString'])
  const target = pick([point(), point(), { x: NaN, y: 1 }])
  const cases = {
    region: ({ mobile }) => mobile.fitRegion(width, height, region, 1.4, focus),
    defaults: ({ mobile }) => mobile.fitRegion(width, height, region),
    scene: ({ mobile }) => mobile.scenePoint(width, height, area),
    reason: ({ mobile }) => mobile.buildReason(state),
    affordable: ({ mobile }) => mobile.affordable(unit, resources),
    drag: ({ mobile }) => mobile.mapDrag(width, height, area.scale),
    hex: ({ mobile }) => mobile.battleHex(target),
    town: ({ mobile }) => mobile.fitTown(width, height, focus),
    whole: ({ mobile }) => mobile.fitTown(width, height, focus, true),
    schools: ({ schools }) =>
      [state, undefined, null, NaN, -0, '0'].map(schools.spellSchoolIndex),
  }
  return compareAll(cases, modules)
}

function controllerCases(modules) {
  const autocombat = steps(['request', 'update', 'update'], () => ({
    state: battleState(),
    enabled: flag(),
  }))
  const recovery = steps(['request', 'update', 'update'], () => ({
    state: { ...battleState(), mode: pick(['battle', 'battle', 'map']) },
    args: pick([[], [44, 1], [38], [12, 5], [null, 3]]),
  }))
  const transition = steps(['begin', 'receive', 'frame', 'frame'], () => ({
    next: compact({
      mode: pick(['map', 'hero', 'fort', 'other', 'battle']),
      openTownHall: pick([undefined, undefined, true]),
      loaded: flag(),
    }),
    current: pick(['map', 'hero', 'fort', undefined]),
  }))
  const quick = random() < 0.3
  const checksReady = random() < 0.8
  const swap = steps(['begin', 'settle', 'settle', 'settle'], () => ({
    source: pick([null, 1, 2, 3]),
    destination: { slot: integer(1, 3), name: pick(['A', '', null]) },
    window: pick([null, undefined, heroWindow(), heroWindow(), heroWindow()]),
  }))
  const cases = {
    autocombat: ({ autocombat: module }) => {
      const wheel = clockwork(autocombat)
      const controller = module.createBattleAutocombat({
        command: (...args) => wheel.log.push(args),
        onChange: (value) => wheel.log.push(['change', value]),
        onError: (message) => wheel.log.push(['error', message]),
        clock: wheel.clock,
        ...(quick ? { retry: 100, timeout: 1500 } : {}),
      })
      return wheel.play(controller, {
        request: (target, { state, enabled }) => target.request(state, enabled),
        update: (target, { state }) => target.update(state),
      })
    },
    recovery: ({ targeting }) => {
      const wheel = clockwork(recovery)
      const controller = targeting.createSpellTargetingRecovery({
        command: (...args) => wheel.log.push(args),
        onChange: () => wheel.log.push('change'),
        onError: (message) => wheel.log.push(['error', message]),
        clock: wheel.clock,
      })
      return wheel.play(controller, {
        request: (target, { state, args }) => target.request(state, ...args),
        update: (target, { state }) => target.update(state),
      })
    },
    transition: ({ transition: module }) => {
      const wheel = clockwork(transition)
      const controller = module.createHeroTransition(
        (next) => wheel.log.push(['apply', next]),
        {
          now: wheel.clock,
          ...(quick ? { timeout: 200 } : {}),
          ...(checksReady ? { ready: (next) => next.loaded !== false } : {}),
        },
      )
      return wheel.play(controller, {
        begin: (target, { current }) => target.begin(current),
        receive: (target, { next, current }) => target.receive(next, current),
        frame: (target) => target.frame(),
      })
    },
    swap: ({ swap: module }) => {
      const wheel = clockwork(swap)
      const controller = module.createArtifactSwapReturn((...args) =>
        wheel.log.push(args),
      )
      return wheel.play(controller, {
        begin: (target, { source, destination }) =>
          target.begin(source, destination, 'A'),
        settle: (target, { window }) => target.settle(window),
      })
    },
  }
  return compareAll(cases, modules)
}

function heroWindow() {
  const slot = (number) =>
    compact({
      slot: number,
      name: pick([undefined, 'A', 'B', '']),
      allowed: pick([true, true, false, undefined]),
    })
  return {
    picked: pick([true, true, true, false]),
    slots: [slot(1), slot(2)],
    backpack: [slot(3), slot(4)],
  }
}

function rosterCases(modules, creature) {
  let unit = pick([null, undefined, creature(), creature(), creature()])
  let roster = pick([
    undefined,
    list((index) => pick([null, creature(index), creature(index)]), 8),
    Array.from({ length: 7 }, (_item, index) => ({
      ...creature(index),
      name: 'Pile ' + index,
      count: integer(1, 60),
    })),
  ])
  if (random() < 0.4) {
    const model = {
      ...creature(),
      name: 'Modèle',
      count: integer(20, 60),
      shooter: false,
      combatTraits: { abilities: pick([[], [bonus()]]) },
      nativeFlags: null,
    }
    const variant = (index) => ({
      ...model,
      id: index,
      slot: index,
      name: 'Variante ' + index,
      count: model.count + integer(-6, 6),
    })
    unit = { ...variant(50), slot: undefined }
    roster = Array.from({ length: 7 }, (_item, index) => variant(index))
  }
  const language = pick([undefined, 'fr', 'en'])
  const hero = () =>
    compact({
      id: integer(1, 3),
      needsLastStack: flag(),
      slots: pick([
        undefined,
        null,
        list(
          () =>
            pick([
              null,
              { id: integer(0, 12), count: pick([0, null]) },
              { id: integer(0, 12), count: integer(1, 9) },
              { id: integer(0, 12), count: integer(1, 9) },
              { id: integer(0, 12), count: integer(1, 9) },
            ]),
          14,
        ),
      ]),
    })
  const from = pick([null, hero(), hero(), hero()])
  const to = pick([undefined, hero(), hero(), hero()])
  const preview = () =>
    compact({
      id: integer(0, 5),
      previewKey: pick([undefined, null, 'k1', 'k2']),
      previewAtlas: flag(),
    })
  const previews = pick([undefined, null, list(preview, 5), list(preview, 5)])
  const rects = pick([
    undefined,
    null,
    new Map([
      ['k1', 1],
      [3, 1],
    ]),
    new Set([1]),
  ])
  const previewState = compact({
    mode: pick(['creature', 'recruit', 'fort', 'map']),
    previewUnits: previews,
    fortSelectedId: pick([undefined, null, 1, 2, 3, 1.5]),
  })
  const command = pick([integer(0, 95), 14, 62])
  const commandValue = pick([0, 1, 17])
  const attack = amount()
  const defense = amount()
  const cases = {
    score: ({ power }) => power.scoreCreatureStack(unit),
    traits: ({ power }) => {
      const { sum, ...traits } = power.creatureCombatTraits(unit)
      return [
        traits,
        ...bonusTypes.flatMap((type) => [
          sum(type),
          sum(type, true),
          sum(type, false, 1),
        ]),
      ]
    },
    factor: ({ power }) => power.attackDefenseFactor(attack, defense),
    morale: ({ power }) => power.moraleActionFactor(attack),
    advice: ({ advisor }) =>
      advisor.adviseCreatureExchange(unit, roster, language),
    transfer: ({ transfer }) => transfer.bulkTransferSummary(from, to),
    previews: ({ preview: module }) =>
      module.fortPreviewSources(previews, rects),
    ready: ({ transition }) =>
      transition.creaturePreviewsReady(previewState, rects),
    opens: ({ transition }) => [
      transition.opensMobileWindow(command),
      transition.opensMobileWindow(command, commandValue),
    ],
  }
  return compareAll(cases, modules)
}

const totals = new Map()
function compareAll(cases, { previous, current }) {
  for (const [name, action] of Object.entries(cases)) {
    const saved = seed
    const before = outcome((log) => action(previous, log))
    seed = saved
    const after = outcome((log) => action(current, log))
    const total = totals.get(name) ?? { runs: 0, errors: 0, differences: 0 }
    total.runs += 1
    if (before.error) total.errors += 1
    if (!isDeepStrictEqual(before, after)) {
      total.differences += 1
      if (total.differences === 1)
        console.error(name, JSON.stringify({ before, after }).slice(0, 3000))
    }
    totals.set(name, total)
  }
}

async function scrollLog(module, book, choice) {
  const log = []
  const scroll = module.createSpellScroll((...args) => log.push(args))
  for (const page of book) {
    log.push(scroll.accept(page.state, page.identity))
    await Promise.resolve()
    if (page.choose)
      scroll.choose({ id: 1, nativePage: choice }, () => log.push('cast'))
    if (page.reset) scroll.reset()
  }
  return log
}

async function scrollCases({ previous, current }) {
  const book = list(
    () => ({
      identity: pick([1, 1, 1, 2]),
      choose: random() < 0.2,
      reset: random() < 0.05,
      state: compact({
        page: pick([undefined, null, 0, 1, 2]),
        pages: pick([undefined, null, 1, 3, 3, 3, '3']),
        school: pick([0, 0, 0, 1]),
        combatSpells: pick([undefined, false]),
        inCombat: pick([false, false, false, true, undefined]),
        scrollable: pick([undefined, undefined, true]),
        spells: pick([
          undefined,
          null,
          list((id) => ({ id: id % 4, id2: id }), 6),
        ]),
        extra: 1,
      }),
    }),
    9,
  )
  const choice = integer(0, 3)
  const before = await scrollLog(previous.scroll, book, choice)
  const after = await scrollLog(current.scroll, book, choice)
  compareAll(
    { scroll: ({ scroll }) => (scroll === previous.scroll ? before : after) },
    { previous, current },
  )
}

const aliases = {
  phase: 'battle-phase',
  action: 'battle-action',
  autocombat: 'battle-autocombat',
  targeting: 'spell-targeting',
  schools: 'spell-schools',
  scroll: 'spell-scroll',
  mobile: 'mobile-layout',
  scene: 'battle-scene',
  siege: 'battle-siege',
  transfer: 'army-transfer',
  swap: 'artifact-swap-return',
  power: 'creature-power',
  preview: 'creature-preview-source',
  transition: 'hero-transition',
  advisor: 'creature-exchange-advisor',
}
const load = async (folder) =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(aliases).map(async ([alias, name]) => [
        alias,
        await import(pathToFileURL(join(folder, 'web', `${name}.mjs`)).href),
      ]),
    ),
  )

try {
  const modules = {
    previous: await load(previousFolder),
    current: await load(root),
  }
  let exportsChanged = 0
  for (const [alias, module] of Object.entries(modules.previous)) {
    const other = modules.current[alias]
    const same =
      isDeepStrictEqual(Object.keys(module), Object.keys(other)) &&
      Object.keys(module).every((key) =>
        typeof module[key] === 'function'
          ? typeof other[key] === 'function' &&
            module[key].length === other[key].length
          : isDeepStrictEqual(module[key], other[key]) &&
            Object.isFrozen(module[key]) === Object.isFrozen(other[key]),
      )
    if (!same) {
      exportsChanged += 1
      console.error('exports', alias)
    }
  }
  const { creatureCombatProfiles } = await import(
    pathToFileURL(join(root, 'web/creature-combat-profiles-data.mjs')).href
  )
  const creature = creatureMaker(Object.keys(creatureCombatProfiles))
  for (let round = 0; round < rounds; round++) {
    battleCases(modules)
    layoutCases(modules)
    controllerCases(modules)
    rosterCases(modules, creature)
    await scrollCases(modules)
  }
  const differences = [...totals.values()].reduce(
    (sum, total) => sum + total.differences,
    exportsChanged,
  )
  console.log(
    JSON.stringify(
      {
        reference: git(['rev-parse', reference]).trim(),
        rounds,
        differences,
        cases: Object.fromEntries(totals),
      },
      null,
      1,
    ),
  )
  process.exitCode = differences ? 1 : 0
} finally {
  rmSync(previousFolder, { recursive: true, force: true })
}
