import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TOWN_SITES, factionPortraitBuildings } from '../web/town-portrait.mjs'
import { townBuildingArt } from '../web/town/building-art.mjs'
import {
  denseTownBuildings,
  wrapTownBuildingLabel,
} from '../web/town-building-layout.mjs'
import {
  townBuildingNames,
  localizedTownBuildingName,
} from '../web/town-building-names.mjs'
import {
  townActionIcon,
  townWarMachineIcon,
} from '../web/town-action-icons.mjs'
import { required } from '../src/browser/required-value.mts'
import type { PackedTownBuilding } from '../src/browser/town-building-layout.mts'
import type {
  PlacedTownBuilding,
  TownBuilding,
} from '../src/browser/town-portrait-layout.mts'
function records(faction: string): TownBuilding[] {
  const keys =
      faction === 'goonk'
        ? TOWN_SITES.flatMap((s) => s[1])
        : Object.keys(required(townBuildingArt[faction], 'faction artwork')),
    bases = new Map<string, number>()
  return [...new Set(keys)].map((key, id) => {
    const family = key
      .replace(/dwellingUp\d?Lvl/, 'dwellingLvl')
      .replace(/mageGuild\d/, 'mageGuild1')
      .replace(/citadel|castle/, 'fort')
      .replace(/townHall|cityHall|capitol/, 'villageHall')
    if (!bases.has(family)) bases.set(family, id)
    const baseId = required(bases.get(family), 'base building')
    return {
      id,
      baseId,
      upgradeId: id === baseId ? -1 : baseId,
      key: (faction === 'goonk' ? 'goonk' : 'core') + ':' + key,
      name: townBuildingNames[faction]?.[key]?.en || key,
      built: true,
    }
  })
}
test('Complete English and French names fit separate sprite/caption touch cells in all ten factions', () => {
  for (const faction of ['goonk', ...Object.keys(townBuildingArt)])
    for (const language of ['en', 'fr'])
      for (const [w, h] of [
        [320, 344],
        [360, 427],
        [430, 635],
        [472, 279],
        [780, 768],
      ] satisfies [number, number][]) {
        const base = factionPortraitBuildings(
            w,
            h,
            records(faction),
            faction,
          ).map((b) => ({
            ...b,
            label: localizedTownBuildingName(b, faction, language),
          })),
          packed = denseTownBuildings(w, h, base, faction, language)
        assert.equal(packed.length, base.length)
        for (const b of packed) {
          assert.equal(
            b.label,
            required(
              base.find((x) => x.id === b.id),
              'original building',
            ).label,
          )
          assert(b.labelLines?.length, 'Captions reserve measured rows')
          assert.equal(
            b.labelLines.join(' ').replace(/\s+/g, ' '),
            b.label.replace(/\s+/g, ' '),
            'No truncated names',
          )
          assert(b.hit.w >= 44 && b.hit.h >= 44)
          assert(
            b.hit.x >= 0 &&
              b.hit.y >= 0 &&
              b.hit.x + b.hit.w <= w + 0.01 &&
              b.hit.y + b.hit.h <= h + 0.01,
          )
          assert(
            b.y + b.h <=
              b.hit.y +
                b.hit.h -
                required(b.labelHeight, 'caption height') +
                0.01,
            'Caption stays below its building',
          )
        }
        for (let i = 0; i < packed.length; i++)
          for (let j = i + 1; j < packed.length; j++) {
            const a = required(packed[i], 'first building').hit,
              b = required(packed[j], 'second building').hit
            assert(
              !(
                a.x < b.x + b.w &&
                b.x < a.x + a.w &&
                a.y < b.y + b.h &&
                b.y < a.y + a.h
              ),
              'Disjoint cells ' + [faction, language, w, h, i, j],
            )
          }
      }
})
test('Native names translate in both directions without overriding renamed buildings', () => {
  const names = required(
    required(townBuildingNames.goonk, 'town names').dwellingUp2Lvl2,
    'dwelling name',
  )
  assert.equal(
    localizedTownBuildingName(
      { key: 'goonk:dwellingUp2Lvl2', name: names.en },
      'goonk',
      'fr',
    ),
    names.fr,
  )
  assert.equal(
    localizedTownBuildingName(
      { key: 'goonk:dwellingUp2Lvl2', name: names.fr },
      'goonk',
      'en',
    ),
    names.en,
  )
  assert.equal(
    localizedTownBuildingName(
      { key: 'goonk:dwellingUp2Lvl2', name: 'Custom sanctuary' },
      'goonk',
      'fr',
    ),
    'Custom sanctuary',
  )
  assert.deepEqual(
    wrapTownBuildingLabel('Bubu Supreme Fartomancer Sanctuary', 90),
    ['Bubu Supreme', 'Fartomancer', 'Sanctuary'],
  )
})
test('Town actions share embedded gold artwork and select the offered war machine icon', () => {
  for (const key of [
    'hall',
    'armies',
    'build',
    'heroes',
    'market',
    'guild',
    'ballista',
    'ammo',
    'tent',
  ])
    assert.match(townActionIcon(key), /^data:image\/svg\+xml,/)
  assert.equal(
    townWarMachineIcon({ key: 'core:ammoCart' }),
    townActionIcon('ammo'),
  )
  assert.equal(
    townWarMachineIcon({ key: 'core:firstAidTent' }),
    townActionIcon('tent'),
  )
  assert.equal(
    townWarMachineIcon({ key: 'core:ballista' }),
    townActionIcon('ballista'),
  )
})
test('Changing the native subtitle language preserves every sprite and touch rectangle', () => {
  const geometry = (buildings: PackedTownBuilding<PlacedTownBuilding>[]) =>
    buildings.map(({ id, x, y, w, h, hit, labelHeight }) => ({
      id,
      x,
      y,
      w,
      h,
      hit,
      labelHeight,
    }))
  for (const faction of ['goonk', ...Object.keys(townBuildingArt)])
    for (const [width, height] of [
      [320, 344],
      [360, 427],
      [430, 635],
      [472, 279],
      [324, 320],
      [780, 768],
    ] satisfies [number, number][]) {
      const inLanguage = (language: string) => {
        const source = records(faction).map((b) => ({
          ...b,
          name: localizedTownBuildingName(b, faction, language),
        }))
        return denseTownBuildings(
          width,
          height,
          factionPortraitBuildings(width, height, source, faction).map((b) => ({
            ...b,
            label: localizedTownBuildingName(b, faction, language),
          })),
          faction,
          language,
        )
      }
      assert.deepEqual(
        geometry(inLanguage('en')),
        geometry(inLanguage('fr')),
        [faction, width, height].join(':'),
      )
    }
})
