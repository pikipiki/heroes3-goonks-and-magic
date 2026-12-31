import { describe, expect, it, vi } from 'vitest'

import type * as Noise from '../../src/browser/relief/town/land/land-noise.mts'
import type * as Castle from '../../src/browser/relief/town/lands/castle-land.mts'
import type * as Places from '../../src/browser/relief/town/land/land-place.mts'
import type * as Plants from '../../src/browser/relief/town/land/plant-forms.mts'
import type * as Boxes from '../../src/browser/relief/town/land/site-boxes.mts'
import type * as Ground from '../../src/browser/relief/town/land/town-ground.mts'
import type * as Passes from '../../src/browser/relief/town/land/town-land-passes.mts'
import type * as Stands from '../../src/browser/relief/town/land/town-stands.mts'
import type * as Volumes from '../../src/browser/relief/town/land/town-volumes.mts'
import type * as Models from '../../src/browser/relief/town/town-models.mts'
import type { TownModel } from '../../src/browser/relief/contracts/town.types.mts'
import type {
  StandingPlant,
  TownIslet,
  TownPlant,
} from '../../src/browser/relief/town/land/town-land.types.mts'

const { alongAt, footAt, placeOnLand } = await vi.importActual<typeof Places>(
  '../../generated/web/relief/town/land/land-place.mjs',
)
const { hills, landNoise, ridges, smooth } = await vi.importActual<
  typeof Noise
>('../../generated/web/relief/town/land/land-noise.mjs')
const { createPlantMesh, PLANT_FORMS } = await vi.importActual<typeof Plants>(
  '../../generated/web/relief/town/land/plant-forms.mjs',
)
const { siteBoxes, siteOfPicture } = await vi.importActual<typeof Boxes>(
  '../../generated/web/relief/town/land/site-boxes.mjs',
)
const { createGroundAt, pathDistance } = await vi.importActual<typeof Ground>(
  '../../generated/web/relief/town/land/town-ground.mjs',
)
const { raisedSun } = await vi.importActual<typeof Passes>(
  '../../generated/web/relief/town/land/town-land-passes.mjs',
)
const { hidesBuilding, standsOnIslets, standsOnLand } = await vi.importActual<
  typeof Stands
>('../../generated/web/relief/town/land/town-stands.mjs')
const { createTownVolumes } = await vi.importActual<typeof Volumes>(
  '../../generated/web/relief/town/land/town-volumes.mjs',
)
const { TOWN_MODELS } = await vi.importActual<typeof Models>(
  '../../generated/web/relief/town/town-models.mjs',
)

const { CASTLE_LAND } = await vi.importActual<typeof Castle>(
  '../../generated/web/relief/town/lands/castle-land.mjs',
)

const TOWNS = Object.entries(TOWN_MODELS)
const FORMS: readonly TownPlant[] = [
  'oak',
  'bareOak',
  'willow',
  'fir',
  'palm',
  'bush',
  'grass',
  'reeds',
  'cactus',
  'mushroom',
  'boulder',
  'crag',
  'spire',
  'crystals',
  'grave',
]
const NUMBERS_PER_STAND = 8
const EYE_HEIGHT = 1446
const MIDDLE = 512

function landOf({ land, scenery, sheet }: TownModel) {
  const sites = siteBoxes(scenery, sheet.areas)
  const groundAt = createGroundAt(land.ground, sites)
  const boxes = [...sites.values()]
  const stands = standsOnLand(land, groundAt, boxes, 1)

  return { sites, groundAt, boxes, stands }
}

function shownPlant({ plant, place, scale }: StandingPlant) {
  const [across, upward, distance] = place
  const enlargement = distance / EYE_HEIGHT
  const height = PLANT_FORMS[plant].height
  const shownAcross = MIDDLE + across / enlargement
  const along = EYE_HEIGHT * Math.log(distance / 1300)
  const rise = upward / enlargement
  const shown = (scale * height) / enlargement

  return { plant, across: shownAcross, along, rise, shown }
}

describe('the places of the land', () => {
  it('puts a point back on the same line of the picture', () => {
    const along = alongAt(900)

    expect(footAt(along)).toBeCloseTo(900)
    expect(placeOnLand({ across: MIDDLE, along }, 10)[0]).toBe(0)
  })

  it('keeps the noise between nothing and one', () => {
    const heights: number[] = []

    for (let across = -900; across < 1300; across += 37.7) {
      heights.push(landNoise(across / 90, -across / 70))
      heights.push(hills(across, across * 2, 300))
      heights.push(ridges(across, across * 3, 300))
    }

    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...heights)).toBeLessThanOrEqual(1)
    expect(smooth(0, 1, 2)).toBe(1)
  })

  it('measures the way to a path', () => {
    const start = { across: 0, along: 0 }
    const finish = { across: 100, along: 0 }

    expect(pathDistance({ across: 50, along: 30 }, start, finish)).toBe(30)
    expect(pathDistance({ across: 130, along: 40 }, start, finish)).toBe(50)
  })

  it('raises a low sun so the shadows stay short', () => {
    const raised: readonly number[] = raisedSun([0, 0, 1])
    const [across, upward, away] = raised

    expect(across).toBe(0)
    expect(Number(upward) / Number(away)).toBeCloseTo(0.42)
    expect(raisedSun([0, 1, 0])).toEqual([0, 1, 0])
  })
})

describe('the room of the buildings', () => {
  it('finds the building of each picture', () => {
    expect(siteOfPicture('dwellingUp2Lvl7B')).toBe('dwellingLvl7')
    expect(siteOfPicture('mageGuild4')).toBe('mageGuild1')
    expect(siteOfPicture('capitol')).toBe('villageHall')
  })

  it('takes the largest picture, a usual one, and no flying gate', () => {
    const scenery: TownModel['scenery'] = {
      sites: {
        fort: { middle: 500, foot: 300, distanceFoot: 340, scale: 2 },
        unknown: { middle: 200, foot: 900, scale: 1 },
        gate: { middle: 10, foot: 10, scale: 1, kind: 'gate' },
      },
      lamps: {},
      smoke: {},
    }
    const areas = {
      fort: { x: 0, y: 0, w: 50, h: 90 },
      castle: { x: 0, y: 0, w: 80, h: 60 },
    }

    const boxes = siteBoxes(scenery, areas)

    expect([...boxes.keys()]).toEqual(['fort', 'unknown'])
    expect(boxes.get('fort')).toMatchObject({ rise: 40, half: 80, height: 180 })
    expect(boxes.get('unknown')).toMatchObject({ rise: 0, half: 65 })
  })
})

describe('the plants', () => {
  it.each(FORMS)('draws a %s', (plant) => {
    const { triangles } = createPlantMesh(plant, 1, CASTLE_LAND.flora)

    expect(triangles.length).toBeGreaterThan(5)
  })

  it('makes a floating island of two rocks and some trees', () => {
    const islet: TownIslet = { across: 0, along: 9, rise: 300, breadth: 90 }

    const stands = standsOnIslets([islet])

    expect(stands.map(({ plant }) => plant)).toEqual([
      'crag',
      'crag',
      'fir',
      'bush',
      'fir',
      'bush',
    ])
    expect(stands[1]?.stretch).toBeLessThan(0)
  })
})

describe.each(TOWNS)('the land of %s', (_faction, model) => {
  const { sites, groundAt, boxes, stands } = landOf(model)

  it('carries each building on dry ground at its own height', () => {
    for (const { across, along, rise } of boxes) {
      const point = groundAt({ across, along })

      expect(Math.abs(point.rise - rise)).toBeLessThan(26)
      expect(point.depth).toBeLessThan(0)
    }
  })

  it('never puts a plant in front of a building', () => {
    const standing = stands.filter(({ stretch }) => stretch > 0)
    const hiding = standing.filter((plant) =>
      hidesBuilding(shownPlant(plant), boxes),
    )

    expect(standing.length).toBeGreaterThan(60)
    expect(hiding).toEqual([])
  })

  it('never raises the ground over the foot of a building', () => {
    for (const { across, along, foot } of sites.values()) {
      for (let near = along - 40; near > along - 700; near -= 40) {
        const { rise } = groundAt({ across, along: near })

        expect(footAt(near) - rise).toBeGreaterThan(foot - 12)
      }
    }
  })

  it('draws fewer volumes in light quality', () => {
    const { land, scenery, sheet } = model

    const high = createTownVolumes(land, scenery, sheet, 'high')
    const light = createTownVolumes(land, scenery, sheet, 'light')

    const [most, least] = [high, light].map(({ groups }) => {
      const numbers = groups.reduce((total, group) => {
        return total + group.stands.length
      }, 0)

      return numbers / NUMBERS_PER_STAND
    })

    expect(Number(least)).toBeLessThan(Number(most) * 0.7)
    expect(light.ground.triangles.length).toBeLessThan(
      high.ground.triangles.length / 2,
    )
  })
})

describe('the ten lands', () => {
  it('all have their own shape and their own colours', () => {
    const grounds = TOWNS.map(([, { land }]) => land.ground)
    const forms = new Set(grounds.map(({ form }) => form))
    const paints = new Set(grounds.map(({ paint }) => paint.lower.join()))

    expect(forms.size).toBe(10)
    expect(paints.size).toBe(10)
  })
})
