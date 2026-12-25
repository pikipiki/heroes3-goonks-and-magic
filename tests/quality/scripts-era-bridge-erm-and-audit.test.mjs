import { expect, it } from 'vitest'
import { compileErmDefinitions } from '../../scripts/era-bridge/erm.mjs'
import {
  compileRosterOptionBlock,
  originalRosterOptionBlocks,
} from '../../scripts/era-bridge/erm-options.mjs'

function makeBaselineTown() {
  return [
    ['core:a0', 'core:a1'],
    ['core:b0', 'core:b1'],
    ['core:c0', 'core:c1'],
    ['core:d0', 'core:d1'],
    ['core:e0', 'core:e1'],
    ['core:f0', 'core:f1'],
    ['core:g0', 'core:g1', 'core:g2', 'core:g3'],
    ['core:h0'],
  ]
}

function makeAllTowns() {
  const towns = {}

  for (let idx = 0; idx < 9; idx++) {
    towns[`core:t${idx}`] = makeBaselineTown()
  }

  return towns
}

it('compiles declarative ERM definitions and rejects cycles, duplicates and invalid targets', () => {
  const resolveCreature = (num) =>
    ({ 1: 'core:a', 2: 'core:b', 3: 'core:c' })[num]

  const resolveTown = (num) => (num === 0 ? 'core:castle' : undefined)

  const compiled = compileErmDefinitions(
    [
      'ZVSE2',
      '; comment',
      '// line comment',
      '!#DC(BASE) = 1;',
      '!?FU(OnGameEnter);',
      '!!MA:U(BASE)/2;',
      '!!MA:U(BASE)/2;',
      '!!MA:U2/3;',
      '!!UN:T0/0/1/2;',
      '!!UN:T0/0/0/1;',
    ].join('\n'),
    {
      resolveCreature,
      resolveTown,
      baselineTowns: { 'core:castle': makeBaselineTown() },
    },
  )

  expect(compiled.creatures['core:a'].upgrades).toEqual(['core:b'])
  expect(compiled.factions['core:castle'].town.creatures[0][1]).toBe('core:b')

  expect(() => compileErmDefinitions('!!MA:U1/2;!!MA:U2/3;')).toThrow(
    /Multiple instructions/,
  )
  expect(() => compileErmDefinitions('!#DC(X) = 1;\n!#DC(X) = 2;')).toThrow(
    /Duplicate constant/,
  )
  expect(() => compileErmDefinitions('!!MA:U(MISSING)/2;')).toThrow(
    /Unresolved constant/,
  )
  expect(() => compileErmDefinitions('!!MA:U1/2;')).toThrow(
    /Unresolved ERA creature/,
  )
  expect(() =>
    compileErmDefinitions('!!MA:U1/1;', { resolveCreature }),
  ).toThrow(/Self-referential/)
  expect(() =>
    compileErmDefinitions('!!MA:U1/2;\n!!MA:U2/1;', { resolveCreature }),
  ).toThrow(/upgrade cycle/)
  expect(() =>
    compileErmDefinitions('!!UN:T9/0/0/1;', { resolveCreature }),
  ).toThrow(/Unresolved ERA town/)
  expect(() =>
    compileErmDefinitions('!!UN:T0/9/0/1;', { resolveCreature, resolveTown }),
  ).toThrow(/outside VCMI limits/)
  expect(() =>
    compileErmDefinitions('!!UN:T0/0/0/1;', { resolveCreature, resolveTown }),
  ).toThrow(/complete native town roster/)
  expect(() =>
    compileErmDefinitions('!!UN:T0/0/5/1;', {
      resolveCreature,
      resolveTown,
      baselineTowns: { 'core:castle': makeBaselineTown() },
    }),
  ).toThrow(/sparse creature roster/)
  expect(() => compileErmDefinitions('!!HE-1:B0/?z1;')).toThrow(
    /no verified native adapter/,
  )
})

function lines4th(creature) {
  return [
    '!?FU(OnGameEnter);',
    '!!UN:P(WOG_OPT_4TH_UPGRADES)/?y99;',
    '!!FU&y99=1:E;',
    ...Array.from(
      { length: 9 },
      (unused, idx) => `!!UN:T${idx}/6/3/${creature};`,
    ),
  ].join('\n')
}

function lines8th(creature) {
  return [
    '!?FU(OnGameEnter);',
    '!!UN:P(WOG_OPT_8TH_MONSTERS)/?y99;',
    '!!FU&y99=0:E;',
    ...Array.from(
      { length: 9 },
      (unused, idx) => `!!UN:T${idx}/7/0/${creature};`,
    ),
  ].join('\n')
}

it('compiles strict roster option blocks for 4th upgrades and 8th monsters', () => {
  const blocks = originalRosterOptionBlocks(
    `${lines4th(-1)}\n\n${lines8th(10)}`,
  )

  expect(blocks).toHaveLength(2)

  const resolveTown = (num) => `core:t${num}`

  const resolveCreature = (num) => (num === 10 ? 'wog:eighth' : undefined)

  const skipped = compileRosterOptionBlock(lines4th(-1), {
    options: { WOG_OPT_4TH_UPGRADES: true },
    resolveTown,
    baselineTowns: makeAllTowns(),
  })

  expect(skipped.executed).toBe(false)

  const removed4th = compileRosterOptionBlock(lines4th(-1), {
    options: { WOG_OPT_4TH_UPGRADES: false },
    resolveTown,
    baselineTowns: makeAllTowns(),
  })

  expect(removed4th.factions['core:t0'].town.creatures[6]).toHaveLength(3)

  const sevenTiers = makeAllTowns()

  for (const key of Object.keys(sevenTiers))
    sevenTiers[key] = sevenTiers[key].slice(0, 7)

  const added8th = compileRosterOptionBlock(lines8th(10), {
    options: { WOG_OPT_8TH_MONSTERS: true },
    resolveTown,
    resolveCreature,
    baselineTowns: sevenTiers,
  })

  expect(added8th.factions['core:t0'].town.creatures[7]).toEqual(['wog:eighth'])

  const removed8th = compileRosterOptionBlock(lines8th(-1), {
    options: { WOG_OPT_8TH_MONSTERS: true },
    resolveTown,
    baselineTowns: makeAllTowns(),
  })

  expect(removed8th.factions['core:t0'].town.creatures).toHaveLength(7)
})

it('rejects malformed or incomplete roster option blocks', () => {
  const resolveTown = (num) => `core:t${num}`

  const resolveCreature = (num) => (num === 10 ? 'wog:eighth' : undefined)

  expect(() => compileRosterOptionBlock('!!HE-1:N;')).toThrow(
    /initialization blocks/,
  )
  expect(() => compileRosterOptionBlock('!?FU(OnGameEnter);')).toThrow(
    /explicit source option/,
  )
  expect(() =>
    compileRosterOptionBlock('!?FU(OnGameEnter);\n!!VRy1:S0;'),
  ).toThrow(/explicit source option/)
  expect(() => compileRosterOptionBlock(lines4th(-1), {})).toThrow(
    /No default is inferred/,
  )
  expect(() =>
    compileRosterOptionBlock(
      '!?FU(OnGameEnter);\n!!UN:P(WOG_OPT_4TH_UPGRADES)/?y99;\n!!FU&y99=0:E;\n!!VRy1:S0;',
      {
        options: { WOG_OPT_4TH_UPGRADES: true },
      },
    ),
  ).toThrow(/Unbound source instruction/)
  expect(() =>
    compileRosterOptionBlock(
      '!?FU(OnGameEnter);\n!!UN:P(WOG_OPT_4TH_UPGRADES)/?y99;\n!!FU&y99=0:E;\n!!UN:T0/6/3/-1;',
      {
        options: { WOG_OPT_4TH_UPGRADES: true },
      },
    ),
  ).toThrow(/All nine source towns/)
  expect(() =>
    compileRosterOptionBlock(
      [
        '!?FU(OnGameEnter);',
        '!!UN:P(WOG_OPT_4TH_UPGRADES)/?y99;',
        '!!FU&y99=0:E;',
        ...Array.from({ length: 9 }, (unused, idx) => `!!UN:T${idx}/7/0/-1;`),
      ].join('\n'),
      { options: { WOG_OPT_4TH_UPGRADES: true } },
    ),
  ).toThrow(/Source option shape changed/)
  expect(() =>
    compileRosterOptionBlock(lines8th(-1), {
      options: { WOG_OPT_8TH_MONSTERS: true },
      resolveTown,
      baselineTowns: { 'core:t0': [] },
    }),
  ).toThrow(/Complete native roster/)
})

it('rejects roster shape drift and unresolved creatures in option blocks', () => {
  const resolveTown = (num) => `core:t${num}`

  const resolveCreature = (num) => (num === 10 ? 'wog:eighth' : undefined)

  const extraTier = makeAllTowns()

  extraTier['core:t0'].push(['extra'])

  expect(() =>
    compileRosterOptionBlock(lines8th(-1), {
      options: { WOG_OPT_8TH_MONSTERS: true },
      resolveTown,
      baselineTowns: extraTier,
    }),
  ).toThrow(/additional tiers/)

  const shortVariants = makeAllTowns()

  shortVariants['core:t0'][6] = ['a', 'b']

  expect(() =>
    compileRosterOptionBlock(lines4th(-1), {
      options: { WOG_OPT_4TH_UPGRADES: false },
      resolveTown,
      baselineTowns: shortVariants,
    }),
  ).toThrow(/unknown creature variants/)

  expect(() =>
    compileRosterOptionBlock(lines8th(99), {
      options: { WOG_OPT_8TH_MONSTERS: true },
      resolveTown,
      resolveCreature,
      baselineTowns: makeAllTowns(),
    }),
  ).toThrow(/Unclosed source creature/)

  const sparse = makeAllTowns()

  sparse['core:t0'] = makeBaselineTown().slice(0, 5)

  expect(() =>
    compileRosterOptionBlock(lines8th(10), {
      options: { WOG_OPT_8TH_MONSTERS: true },
      resolveTown,
      resolveCreature,
      baselineTowns: sparse,
    }),
  ).toThrow(/stay contiguous/)
})
