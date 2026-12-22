let seed = 20261223
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}
const pick = (values) => values[Math.floor(random() * values.length)]
const integer = (low, high) => low + Math.floor(random() * (high - low + 1))
const flag = () => pick([true, true, false, undefined, null, 0, 1, '', 'yes'])
const amount = () =>
  pick([integer(0, 40), integer(-3, 3000), 0, 2.5, NaN, undefined, null, '7'])
const list = (make, high) =>
  Array.from({ length: integer(0, high) }, (_item, index) => make(index))
const compact = (value) =>
  Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined),
  )
const name = () =>
  pick(['Archer', '<b>"Elf" & \'co\'</b>', '', undefined, null, 'Épée', 12])
const places = [
  [100, 100],
  [144, 100],
  [300, 200],
  [718, 196],
  [-40, 40],
  [900, 700],
  [300, -16],
  [300, -14],
  [300, 541],
  [300, 643],
  [-44, 100],
  [0, 100],
  [844, 100],
]
const near = () => {
  const [placeX, placeY] = pick(places)
  const [offsetX, offsetY] = pick([
    [0, 0],
    [0, 0],
    [15, 0],
    [16, 0],
    [0, 15.9],
    [9, 14],
  ])
  return { x: placeX + offsetX, y: placeY + offsetY }
}
const place = () => {
  const [placeX, placeY] = pick(places)
  return { x: placeX, y: placeY }
}

const cell = (index) => ({
  ...place(),
  ...compact({
    hex: index,
    reachable: flag(),
    spellTarget: pick([true, false, undefined, 1]),
    actionLabel: pick(['Cast Bless', 'Heal', 'Attack', '', null, undefined]),
  }),
})
const unit = () => ({
  ...place(),
  ...compact({
    stackId: pick([0, 1, 2, 3, -1, undefined, '1', 2.5]),
    name: name(),
    count: amount(),
    enemy: flag(),
    occupied: pick([undefined, null, [0, 1], [2], [99]]),
    canShootAt: pick([true, true, false, undefined, 1]),
    canMeleeAt: pick([true, true, false, undefined, 1]),
    health: amount(),
    currentHealth: amount(),
    maximumHealth: amount(),
  }),
})
const activeUnit = () =>
  pick([
    undefined,
    null,
    compact({
      controlled: pick([true, true, false, undefined, null, 0, '']),
      key: pick([
        'core:archangel',
        'core:masterGenie',
        'wog.FirstAidTent',
        'core:ogreMage',
        'core:pikeman',
        '',
        null,
        undefined,
      ]),
      canHealOrBuff: pick([true, false, undefined, 1]),
      abilities: pick([
        undefined,
        null,
        [],
        ['Peut soigner'],
        ['Vol', 'GUÉRISON'],
        ['Beneficial aura'],
        ['Vol'],
      ]),
    }),
  ])
const battle = () =>
  compact({
    mode: pick(['battle', 'battle', 'battle', 'map', undefined]),
    round: pick([0, 1, 1, 2, undefined, null]),
    canAct: pick([true, true, true, false, undefined, 1]),
    manualControl: pick([true, undefined, undefined, false, null]),
    autoCombat: pick([false, undefined, undefined, true, 1]),
    tacticsMode: pick([false, undefined, undefined, true]),
    canEndTactics: flag(),
    spellTargeting: pick([false, undefined, true, true, 1]),
    battleCells: pick([undefined, null, ...Array(4).fill(list(cell, 10))]),
    battleUnits: pick([undefined, null, ...Array(6).fill(list(unit, 6))]),
    activeStack: pick([undefined, 0, 1, 2, 3, 9, null]),
    activeUnit: activeUnit(),
    creatureCanCast: pick([true, false, undefined, 1]),
    battleCamera: pick([undefined, null, {}, { active: flag() }]),
  })
const layout = () =>
  compact({
    x: pick([0, 0, 20]),
    y: pick([0, 0, 15]),
    w: pick([800, 800, 300, undefined]),
    h: pick([555, 555, 200, undefined]),
    dx: pick([0, 12]),
    dy: pick([0, 30]),
    scale: pick([1, 0.4, 0.2, 1.7, 3]),
  })
const bounds = () =>
  pick([
    undefined,
    null,
    [],
    'text',
    ...Array(5).fill(
      list(
        () => ({
          ...place(),
          ...compact({
            stackId: pick([0, 1, 2, 3, undefined]),
            w: pick([30, 120, 0, -4, NaN]),
            h: pick([40, 90, 0]),
            renderX: pick([110, 300.5, undefined, null, NaN, '4']),
            renderY: pick([130, 90, undefined, Infinity]),
          }),
        }),
        5,
      ),
    ),
  ])
const portrait = (log) => (creature) => {
  log.push(['portrait', creature])
  return `[${creature.name}]`
}

function battleCases() {
  const state = battle()
  const area = layout()
  const sprites = bounds()
  const complete = pick([true, undefined, false])
  const selected = pick([null, undefined, ...Array(8).fill(near())])
  const invalid = pick([undefined, true, false, 1])
  const targets = list(unit, 6)
  const mark = pick([undefined, true, true, false, 0])
  const guidance = { ready: flag(), actor: pick([null, unit(), unit()]) }
  const publish = () => {
    globalThis.goonkBattleSpriteBounds = sprites
    globalThis.goonkBattleSpriteBoundsComplete = complete
  }
  const target = 'battle-guidance'
  return [
    [target, 'guidance', (module) => module.battleGuidance(state)],
    [
      target,
      'identity',
      (module) => {
        const { label, ready, ...groups } = module.battleGuidance(state)
        const known = [
          ...(state.battleUnits || []),
          ...(state.battleCells || []),
        ]
        return Object.values(groups).map((group) =>
          [group].flat().map((item) => known.indexOf(item)),
        )
      },
    ],
    [
      target,
      'active',
      (module, log, ctx) => module.paintActiveCreature(ctx, guidance, area),
    ],
    [
      target,
      'shots',
      (module, log, ctx) => module.paintShotTargets(ctx, targets, area),
    ],
    [
      target,
      'melee',
      (module, log, ctx) => module.paintMeleeTargets(ctx, targets, area),
    ],
    [
      target,
      'spells',
      (module, log, ctx) =>
        module.paintSpellTargets(ctx, targets, area, invalid),
    ],
    [
      target,
      'selected',
      (module, log, ctx) =>
        module.paintSelectedTile(ctx, selected, area, state, mark),
    ],
    [
      'battle-floor',
      'occlusion',
      (module) => module.battleSpriteOcclusion(state.battleUnits, sprites),
    ],
    [
      'battle-floor',
      'floor',
      (module, log, ctx) => {
        publish()
        return module.paintBattleFloor(ctx, state, area)
      },
    ],
    [
      'battle-floor',
      'explicit',
      (module, log, ctx) => {
        publish()
        return module.paintBattleFloor(ctx, state, area, sprites)
      },
    ],
    [
      'battle-inspection',
      'allowed',
      (module) => module.canInspectBattle(state),
    ],
    ['battle-inspection', 'units', (module) => module.inspectionUnits(state)],
    [
      'battle-inspection',
      'markup',
      (module, log) => module.battleInspectionMarkup(state, portrait(log)),
    ],
    [
      'battle-inspection',
      'plain',
      (module) => module.battleInspectionMarkup(state),
    ],
  ]
}

const stats = () =>
  pick([
    undefined,
    null,
    compact({
      baseHealth: amount(),
      healing: amount(),
      damagePercent: amount(),
      manaPerRound: amount(),
      other: 3,
    }),
  ])
const machine = () =>
  compact({
    name: pick(['Ballista', 'Catapult', '<Tent> & "co"', undefined]),
    level: amount(),
    count: amount(),
    stats: stats(),
    artifact: pick([3, 4, undefined, null, '4']),
    discard: pick([4, undefined, null]),
    active: flag(),
    fieldOnly: flag(),
  })
const equipment = () =>
  compact({
    name: pick(['Ballista', 'Catapult', undefined]),
    slot: pick([12, 13, 16, 17, undefined]),
    icon: pick([31, 0, undefined, 2.5]),
  })

function machineCases() {
  const machines = list(machine, 4)
  const options = pick([
    undefined,
    {},
    compact({
      canChange: flag(),
      equipped: pick([undefined, list(equipment, 5)]),
    }),
  ])
  const [current, next] = [stats(), stats()]
  return [
    [
      'war-machine-stats',
      'stats',
      (module) => module.warMachineStatsMarkup(current, next),
    ],
    [
      'war-machine-stats',
      'machines',
      (module) => module.warMachinesMarkup(machines, options),
    ],
  ]
}

const companion = () =>
  compact({
    unit: pick([
      undefined,
      null,
      ...Array(5).fill(
        compact({
          name: name(),
          attack: amount(),
          defense: amount(),
          damageMin: amount(),
          damageMax: amount(),
          health: amount(),
          speed: amount(),
        }),
      ),
    ]),
    alive: flag(),
    level: amount(),
    experience: amount(),
    nextLevel: amount(),
    stackExperienceEnabled: flag(),
    stackExperience: amount(),
    rank: amount(),
    canResurrect: flag(),
    resurrectionCost: amount(),
    reviveAnywhere: flag(),
    returnToArmy: flag(),
    replacementLossPercent: amount(),
    bannerEnabled: flag(),
    bannerStyle: pick([-1, 0, 3, 8, 9, 2.5, undefined, null, '2']),
    canEquipHeldBanner: flag(),
    canReturnBanner: flag(),
    canEquipBanner: flag(),
    candidates: pick([
      undefined,
      null,
      list(
        (slot) =>
          compact({ slot, id: amount(), name: name(), available: flag() }),
        4,
      ),
    ]),
  })

function henchmanCases() {
  const hero = compact({
    henchman: pick([undefined, null, ...Array(8).fill(companion())]),
    picked: pick([undefined, null, { name: 'Banner' }]),
  })
  const options = compact({ canAct: flag(), pending: flag() })
  return [
    [
      'henchman-sheet',
      'sheet',
      (module, log) =>
        module.renderHenchmanSheet(hero, {
          ...options,
          portrait: portrait(log),
        }),
    ],
    ['henchman-sheet', 'plain', (module) => module.renderHenchmanSheet(hero)],
  ]
}

export const drawCases = () => ({
  language: pick(['fr', 'en']),
  cases: [...battleCases(), ...machineCases(), ...henchmanCases()],
})
