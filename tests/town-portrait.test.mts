import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  TOWN_SITES,
  isGoonkTown,
  townPortraitBuildings,
} from '../web/town-portrait.mjs'
const all = TOWN_SITES.flatMap(([, variants]) =>
  variants.map((key, i) => ({
    id: 100 + TOWN_SITES.findIndex((site) => site[1] === variants) * 10 + i,
    key: 'goonk:' + key,
    built: true,
    name: key,
  })),
)
test('Portrait shows only actual built buildings and selects one highest upgrade per site', () => {
  const records = townPortraitBuildings(390, 590, [
    { id: 7, key: 'goonk:fort', built: true, name: 'Fort' },
    { id: 8, key: 'goonk:castle', built: true, name: 'Castle' },
    { id: 9, key: 'goonk:dwellingLvl1', built: false },
  ])
  assert.equal(records.length, 1)
  if (records[0] === undefined) {
    throw new Error('Missing portrait building')
  }
  assert.equal(records[0].id, 8)
  assert.equal(records[0].key, 'castle')
  const full = townPortraitBuildings(390, 590, all)
  assert.equal(full.length, TOWN_SITES.length)
  assert.equal(new Set(full.map((b) => b.site)).size, TOWN_SITES.length)
})
test('Every building and touch target fits short and tall portrait viewports', () => {
  for (const [width, height] of [
    [320, 344],
    [390, 590],
    [430, 690],
  ] satisfies [number, number][])
    for (const b of townPortraitBuildings(width, height, all)) {
      assert(
        b.x >= 0 &&
          b.y >= 0 &&
          b.x + b.w <= width + 0.01 &&
          b.y + b.h <= height + 0.01,
      )
      assert(b.hit.w >= 44 && b.hit.h >= 44)
      assert(
        b.hit.x >= 0 &&
          b.hit.y >= 0 &&
          b.hit.x + b.hit.w <= width + 0.01 &&
          b.hit.y + b.hit.h <= height + 0.01,
      )
    }
})
test('Goonk faction detection and its missing level-five fallback stay compatible', () => {
  assert(isGoonkTown({ townFaction: 'goonk:goonk' }))
  assert(
    !isGoonkTown({
      townFaction: 'core:castle',
      buildings: [{ key: 'core:fort' }],
    }),
  )
  const [guild] = townPortraitBuildings(390, 590, [
    { id: 5, key: 'goonk:mageGuild5', name: 'Guild', built: true },
  ])
  if (guild === undefined) {
    throw new Error('Missing portrait building')
  }
  assert.equal(guild.key, 'mageGuild5')
  assert.equal(guild.artKey, 'mageGuild4')
  assert.equal(guild.id, 5)
})

test('All nine original factions have portrait layouts with complete in-bounds native buildings', async () => {
  const { townBuildingArt } = await import('../web/town/building-art.mjs')
  const { supportsTownPortrait, factionPortraitBuildings } =
    await import('../web/town-portrait.mjs')
  for (const [faction, catalog] of Object.entries(townBuildingArt)) {
    assert(supportsTownPortrait({ townFaction: 'core:' + faction }))
    const bases = new Map<string, number>()
    let id = 0
    const records = Object.keys(catalog).map((key) => {
      let family = key
        .replace(/dwellingUp2?Lvl/, 'dwellingLvl')
        .replace(/mageGuild\d/, 'mageGuild1')
      if (['citadel', 'castle'].includes(key)) family = 'fort'
      if (['townHall', 'cityHall', 'capitol'].includes(key))
        family = 'villageHall'
      if (!bases.has(family)) bases.set(family, id)
      const baseId = bases.get(family),
        item = {
          id: id++,
          baseId,
          key: 'core:' + key,
          name: key,
          built: true,
          upgradeId: -1,
        }
      if (baseId === undefined) {
        throw new Error('Unregistered family')
      }
      if (item.id !== baseId) item.upgradeId = baseId
      return item
    })
    for (const [w, h] of [
      [320, 344],
      [390, 590],
      [430, 690],
    ] satisfies [number, number][]) {
      const drawn = factionPortraitBuildings(w, h, records, faction)
      assert(drawn.length > 10, faction)
      for (const b of drawn) {
        assert(
          b.x >= 0 &&
            b.y >= 0 &&
            b.x + b.w <= w + 0.01 &&
            b.y + b.h <= h + 0.01,
          faction + ' sprite',
        )
        assert(b.hit.w >= 44 && b.hit.h >= 44)
        assert(
          b.hit.x >= 0 &&
            b.hit.y >= 0 &&
            b.hit.x + b.hit.w <= w + 0.01 &&
            b.hit.y + b.hit.h <= h + 0.01,
          faction + ' target',
        )
      }
    }
  }
})
test('A third-upgrade dwelling replaces its earlier stages in the same portrait family', async () => {
  const { factionPortraitBuildings } = await import('../web/town-portrait.mjs')
  const b = [
    { id: 1, baseId: 1, upgradeId: -1, key: 'core:dwellingLvl1', built: true },
    { id: 2, baseId: 1, upgradeId: 1, key: 'core:dwellingUpLvl1', built: true },
    {
      id: 3,
      baseId: 1,
      upgradeId: 2,
      key: 'third-upgrades:dwellingUp2Lvl1',
      built: true,
    },
  ]
  const rows = factionPortraitBuildings(390, 590, b, 'castle')
  assert.equal(rows.length, 1)
  if (rows[0] === undefined) {
    throw new Error('Missing portrait building')
  }
  assert.equal(rows[0].id, 3)
  assert.equal(rows[0].artKey, 'dwellingUp2Lvl1')
})

test('Goonk final sanctuary keeps the highest dwelling click target and existing coloured building art', () => {
  const rows = townPortraitBuildings(430, 590, [
    { id: 30, key: 'goonk:dwellingLvl1', built: true },
    { id: 37, key: 'goonk:dwellingUpLvl1', built: true },
    { id: 44, key: 'goonk:dwellingUp2Lvl1', built: true },
  ])
  assert.equal(rows.length, 1)
  if (rows[0] === undefined) {
    throw new Error('Missing portrait building')
  }
  assert.equal(rows[0].id, 44)
  assert.equal(rows[0].artKey, 'dwellingUpLvl1')
})
