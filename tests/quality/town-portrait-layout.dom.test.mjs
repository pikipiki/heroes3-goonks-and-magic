import { afterEach, expect, it } from 'vitest'
import {
  TOWN_SITES,
  eighthTownRecruitment,
  eighthTownViewport,
  factionPortraitBuildings,
  isGoonkTown,
  portraitTownFaction,
  supportsTownPortrait,
  townBuildingCardImage,
  townPortraitBuildings,
} from '../../web/town-portrait.mjs'
import { buildingSizes } from '../../web/town-building-sizes.mjs'

const grailSize = buildingSizes.grail

afterEach(() => {
  buildingSizes.grail = grailSize
})

const goonk = (key, extra = {}) => ({
  id: key.length,
  key: `goonk:${key}`,
  built: true,
  ...extra,
})

it('recognises Goonk and illustrated factions', () => {
  expect(isGoonkTown({ townFaction: 'goonk:goonk' })).toBe(true)
  expect(isGoonkTown({ buildings: [{ key: 'goonk:fort' }] })).toBe(true)
  expect(isGoonkTown({})).toBe(false)
  expect(portraitTownFaction({ townFaction: 'goonk:goonk' })).toBe('goonk')
  expect(portraitTownFaction({ townFaction: 'core:castle' })).toBe('castle')
  expect(portraitTownFaction({ townFaction: 'core:unknown' })).toBeNull()
  expect(portraitTownFaction({})).toBeNull()
  expect(supportsTownPortrait({ townFaction: 'core:tower' })).toBe(true)
  expect(supportsTownPortrait({})).toBe(false)
  expect(TOWN_SITES).toHaveLength(19)
})

it('places the highest built Goonk variant of each site within the frame', () => {
  delete buildingSizes.grail

  const buildings = [
    goonk('fort', { id: 1 }),
    goonk('citadel', { id: 2, built: false }),
    goonk('mageGuild5', { id: 3 }),
    goonk('dwellingUp2Lvl1', { id: 4 }),
    goonk('dwellingUp3Lvl7', { id: 5 }),
    goonk('dwellingLvl4', { id: 6 }),
    goonk('grail', { id: 7 }),
    { id: 8, key: 'tavern', built: true },
    { id: 9 },
  ]
  const tall = townPortraitBuildings(390, 700, buildings)

  expect(tall.map((entry) => [entry.site, entry.key, entry.artKey])).toEqual([
    ['fort', 'fort', 'fort'],
    ['guild', 'mageGuild5', 'mageGuild4'],
    ['grail', 'grail', 'grail'],
    ['dwelling1', 'dwellingUp2Lvl1', 'dwellingUpLvl1'],
    ['dwelling4', 'dwellingLvl4', 'dwellingLvl4'],
    ['dwelling7', 'dwellingUp3Lvl7', 'dwellingUpLvl7'],
    ['tavern', 'tavern', 'tavern'],
  ])

  for (const entry of tall) {
    expect(entry.x).toBeGreaterThanOrEqual(0)
    expect(entry.x + entry.w).toBeLessThanOrEqual(390.0001)
    expect(entry.hit.w).toBeGreaterThanOrEqual(44)
  }

  const grail = tall.find((entry) => entry.site === 'grail')

  expect(grail.w / grail.h).toBeCloseTo(0.9)

  const short = townPortraitBuildings(390, 400, buildings)

  expect(short.find((entry) => entry.site === 'dwelling4').h).toBeLessThan(
    tall.find((entry) => entry.site === 'dwelling4').h,
  )
  expect(townPortraitBuildings(390, 700)).toEqual([])
})

it('selects card images for Goonk, illustrated and eighth dwellings', () => {
  const asset = (name) =>
    name.startsWith('goonk/card-fort')
      ? 'card.png'
      : name === 'goonk/structure-tavern.png'
        ? 'structure.png'
        : ''

  const goonkState = { townFaction: 'goonk:goonk' }

  expect(townBuildingCardImage(goonkState, { key: 'goonk:fort' }, asset)).toBe(
    'card.png',
  )
  expect(
    townBuildingCardImage(goonkState, { key: 'goonk:tavern' }, asset),
  ).toBe('structure.png')

  const castle = { townFaction: 'core:castle' }

  expect(townBuildingCardImage(castle, { key: 'core:fort' }, asset)).toMatch(
    /town\/castle\/structures\/fort\.webp$/,
  )
  expect(
    townBuildingCardImage(castle, { key: 'core:dwellingLvl8' }, asset),
  ).toMatch(/town\/eighth\/cathedral-v1\.webp$/)
  expect(townBuildingCardImage(castle, { key: 'core:unknown' }, asset)).toBe('')
  expect(
    townBuildingCardImage({}, { key: 'core:dwellingUpLvl8' }, asset),
  ).toMatch(/town\/null\/structures\/dwellingUpLvl8\.webp$/)
  expect(eighthTownViewport(300, 400)).toEqual({
    x: 0,
    y: 0,
    width: 300,
    height: 400,
    badgeWidth: 0,
  })
})

it('finds the eighth dwelling recruitment only in towns with both dwellings', () => {
  const base = { id: 150, key: 'core:dwellingLvl8', unlocksCreature: { id: 1 } }
  const upgrade = {
    id: 151,
    key: 'core:dwellingUpLvl8',
    built: true,
    unlocksCreature: { id: 2 },
  }

  expect(eighthTownRecruitment({ mode: 'map' })).toBeNull()
  expect(eighthTownRecruitment({ mode: 'town' })).toBeNull()
  expect(eighthTownRecruitment({ mode: 'town', buildings: [base] })).toBeNull()

  const recruits = [
    { id: 7, level: 7 },
    { id: 8, level: 7, variant: 1 },
    { id: 9, level: 6, variant: 3 },
  ]

  expect(
    eighthTownRecruitment({
      mode: 'town',
      buildings: [base, upgrade],
      recruits,
    }),
  ).toMatchObject({ unit: { id: 8 }, built: true, level: 7 })
  expect(
    eighthTownRecruitment({
      mode: 'town',
      buildings: [base, upgrade],
      recruits: [recruits[1], recruits[0]],
    }).unit.id,
  ).toBe(8)
  expect(
    eighthTownRecruitment({
      mode: 'town',
      buildings: [
        { ...base, built: false },
        { ...upgrade, built: false },
      ],
    }),
  ).toMatchObject({ unit: { id: 1 }, built: false })
  expect(
    eighthTownRecruitment({
      mode: 'town',
      buildings: [{ ...base, unlocksCreature: null }, upgrade],
    }).unit.id,
  ).toBe(2)
  expect(
    eighthTownRecruitment({
      mode: 'town',
      buildings: [{ ...base, unlocksCreature: { id: 'x' } }, upgrade],
    }),
  ).toBeNull()
  expect(
    eighthTownRecruitment({
      mode: 'town',
      buildings: [
        { ...base, unlocksCreature: null },
        { ...upgrade, unlocksCreature: null },
      ],
    }),
  ).toBeNull()
})

const castle = (buildingId, key, extra = {}) => ({
  id: buildingId,
  key: `core:${key}`,
  built: true,
  upgradeId: -1,
  ...extra,
})

it('lays out illustrated factions on terraces and a grid of families', () => {
  const buildings = [
    castle(1, 'fort'),
    castle(2, 'citadel', { baseId: 1, upgradeId: 1 }),
    castle(3, 'castle', { baseId: 1, upgradeId: 2, built: false }),
    castle(4, 'mageGuild1'),
    castle(5, 'villageHall'),
    castle(6, 'dwellingLvl1'),
    castle(7, 'dwellingUpLvl1', { baseId: 6, upgradeId: 6 }),
    castle(8, 'dwellingUp2Lvl3', { built: true }),
    castle(9, 'tavern'),
    castle(10, 'shipyard', { built: false }),
    castle(11, 'unknownThing'),
    castle(12, 'dwellingLvl2', { upgradeId: 12 }),
    castle(13, 'marketplace'),
  ]
  const layout = factionPortraitBuildings(390, 700, buildings, 'castle')

  expect(layout.map((entry) => entry.site)).toEqual([
    'fort',
    'mageGuild1',
    'villageHall',
    'marketplace',
    'dwellingLvl1',
    'dwellingLvl2',
    'dwellingUp2Lvl3',
    'tavern',
  ])
  expect(layout[0]).toMatchObject({ key: 'citadel', artKey: 'citadel' })
  expect(layout.find((entry) => entry.site === 'dwellingLvl1').key).toBe(
    'dwellingUpLvl1',
  )

  for (const entry of layout) expect(entry.hit.h).toBeGreaterThanOrEqual(44)

  const dense = factionPortraitBuildings(390, 300, buildings, 'castle', {
    minimumRowHeight: 120,
  })

  expect(dense.length).toBe(layout.length)
  expect(
    factionPortraitBuildings(390, 700, [goonk('fort', { id: 1 })], 'goonk')[0]
      .site,
  ).toBe('fort')
})

it('chooses the built eighth dwelling with its own illustration', () => {
  const eighth = [
    castle(150, 'dwellingLvl8'),
    castle(151, 'dwellingUpLvl8', {
      baseId: 150,
      upgradeId: 150,
      built: false,
    }),
    castle(1, 'fort'),
  ]
  const layout = factionPortraitBuildings(390, 700, eighth, 'castle')

  expect(layout.find((entry) => entry.site === 'dwellingLvl8')).toMatchObject({
    key: 'dwellingLvl8',
    artKey: 'dwellingLvl8',
  })

  const upgraded = factionPortraitBuildings(
    390,
    700,
    [{ ...eighth[0], built: false }, { ...eighth[1], built: true }, eighth[2]],
    'castle',
  )

  expect(upgraded.find((entry) => entry.site === 'dwellingLvl8').key).toBe(
    'dwellingUpLvl8',
  )

  const both = factionPortraitBuildings(
    390,
    700,
    [
      { ...eighth[0], upgradeId: -1 },
      { ...eighth[1], built: true, upgradeId: 152 },
      castle(152, 'dwellingUp2Lvl8', { baseId: 150 }),
      eighth[2],
    ],
    'necropolis',
  )

  expect(both.some((entry) => entry.site === 'dwellingLvl8')).toBe(true)

  const missing = factionPortraitBuildings(
    390,
    700,
    [castle(150, 'dwellingLvl8')],
    'unknownFaction',
  )

  expect(missing).toEqual([])
})

it('covers keyless records, fallback creatures and equal eighth dwellings', () => {
  expect(townPortraitBuildings(390, 700, [{ id: 1, built: true }])).toEqual([])

  const base = { id: 150, key: 'core:dwellingLvl8', unlocksCreature: { id: 1 } }
  const upgrade = {
    id: 151,
    key: 'core:dwellingUpLvl8',
    unlocksCreature: { id: 2 },
  }

  expect(
    eighthTownRecruitment({
      mode: 'town',
      buildings: [base, upgrade],
      recruits: [{ id: 5, level: 3 }],
    }).unit.id,
  ).toBe(1)

  const twins = [
    castle(160, 'dwellingLvl8', { baseId: 150 }),
    castle(150, 'dwellingLvl8'),
    castle(1, 'fort'),
    castle(2, 'citadel', { baseId: 1 }),
  ]

  expect(
    factionPortraitBuildings(390, 700, twins, 'castle').find(
      (entry) => entry.site === 'fort',
    ).id,
  ).toBe(2)
  expect(
    factionPortraitBuildings(390, 700, twins, 'castle').find(
      (entry) => entry.site === 'dwellingLvl8',
    ).id,
  ).toBe(150)
})
