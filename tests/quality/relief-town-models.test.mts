import { existsSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { TOWN_SITES } from '../../web/town-portrait-sites.mjs'
import { buildingSizes } from '../../generated/web/town-building-sizes.mjs'
import { TOWN_MODELS } from '../../generated/web/relief/town/town-models.mjs'
import { townBuildingArt } from '../../generated/web/town/building-art.mjs'

import type {
  TownScenery,
  TownSite,
} from '../../src/browser/relief/contracts/town.types.mts'

type Named<Entry> = Readonly<Record<string, Entry>>

interface CheckedModel {
  readonly scenery: Pick<TownScenery, 'lamps' | 'smoke'> & {
    readonly sites: Named<Pick<TownSite, 'middle' | 'foot'>>
  }
  readonly sheet: { readonly areas: Named<object> }
}

const PICTURE = { width: 1024, height: 1536 }
const MODELS: Named<CheckedModel> = TOWN_MODELS
const DRAWINGS: Named<object> = { ...townBuildingArt, goonk: buildingSizes }
const TOWNS = Object.entries(MODELS)
const FAMILIES = new Map([
  ['citadel', 'fort'],
  ['castle', 'fort'],
  ['townHall', 'villageHall'],
  ['cityHall', 'villageHall'],
  ['capitol', 'villageHall'],
])
const PICTURES = [
  'buildings.webp',
  'relief.webp',
  'windows.png',
  'shape.png',
  'land.png',
  'far-shape.png',
]

const GOONK_SITES = new Map<string, string>()

for (const [site, variants] of TOWN_SITES) {
  for (const variant of variants) {
    GOONK_SITES.set(variant, site)
  }
}

function drawingsOf(faction: string): readonly string[] {
  const names = Object.keys(DRAWINGS[faction] ?? {})

  if (faction === 'goonk') {
    return names.filter((name) => GOONK_SITES.has(name))
  }

  return [...names, 'dwellingLvl8']
}

function placeOf(faction: string, building: string): string {
  const goonkSite = GOONK_SITES.get(building) ?? building

  return faction === 'goonk' ? goonkSite : siteOf(building)
}

function siteOf(artKey: string): string {
  const dwelling = artKey.replace(/Up2?(Lvl\d)B?$/, '$1')
  const building = dwelling.replace(/^mageGuild\d$/, 'mageGuild1')

  return FAMILIES.get(building) ?? building
}

describe.each(TOWNS)('the 3D view of %s', (faction, { scenery, sheet }) => {
  const { sites, lamps, smoke } = scenery
  const buildings = drawingsOf(faction)

  it('has a picture and a place for every building of the town', () => {
    const lost = buildings.filter((building) => {
      return !sheet.areas[building] || !sites[placeOf(faction, building)]
    })

    expect(buildings.length).toBeGreaterThan(1)
    expect(lost).toEqual([])
  })

  it('keeps every place inside the picture', () => {
    for (const { middle, foot } of Object.values(sites)) {
      expect(middle).toBeGreaterThan(0)
      expect(middle).toBeLessThan(PICTURE.width)
      expect(foot).toBeLessThan(PICTURE.height)
    }
  })

  it('lights and smokes only from buildings that have a place', () => {
    const named = [...Object.keys(lamps), ...Object.keys(smoke)]
    const lost = named.filter((site) => !sites[site])

    expect(lost).toEqual([])
  })

  it('has every picture it asks for', () => {
    const folder = new URL(`../../web/relief/${faction}/`, import.meta.url)
    const lost = PICTURES.filter((name) => !existsSync(new URL(name, folder)))

    expect(lost).toEqual([])
  })
})
