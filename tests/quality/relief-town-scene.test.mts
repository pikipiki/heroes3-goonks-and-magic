import { describe, expect, it } from 'vitest'

import { projectPoint } from '../../generated/web/relief/maths/projection.mjs'
import { packScene } from '../../generated/web/relief/graphics/scene-block.mjs'
import { packItems } from '../../generated/web/relief/town/town-batches.mjs'
import { townCamera } from '../../generated/web/relief/town/town-camera.mjs'
import { createTownGrowth } from '../../generated/web/relief/town/town-growth.mjs'
import { townLightAt } from '../../generated/web/relief/town/town-light.mjs'
import { shadowCast } from '../../generated/web/relief/town/town-passes.mjs'
import {
  lampsOf,
  planTown,
} from '../../generated/web/relief/town/town-plan.mjs'
import { placeTargets } from '../../generated/web/relief/town/town-places.mjs'
import {
  distanceAt,
  placeInTown,
} from '../../generated/web/relief/town/town-space.mjs'
import { sparksOf } from '../../generated/web/relief/town/town-sparks.mjs'
import {
  AREAS,
  FORT,
  GATE,
  HALL,
  SCENERY,
  TAVERN,
} from './relief/town-fixtures.mts'

import type { ScreenPoint } from '../../src/browser/relief/contracts/relief.types.mts'
import type * as Growth from '../../src/browser/relief/town/town-growth.types.mts'
import type * as Places from '../../src/browser/relief/town/town-places.mts'
import type * as Plan from '../../src/browser/relief/town/town-plan.mts'
import type {
  ShownBuilding,
  TownAir,
  TownItem,
} from '../../src/browser/relief/contracts/town.types.mts'

const STILL: ScreenPoint = { x: 0, y: 0 }

const planBuildings: typeof Plan.planTown = planTown
const lampsIn: typeof Plan.lampsOf = lampsOf
const placeButtons: typeof Places.placeTargets = placeTargets

function plan(buildings: readonly ShownBuilding[]): readonly TownItem[] {
  return planBuildings(buildings, SCENERY, AREAS)
}

describe('the space of the painted town', () => {
  it('puts a ground point back on the same place of the picture', () => {
    const ground = placeInTown({ x: 700, y: 900 }, distanceAt(900))
    const camera = townCamera({ aspect: 1024 / 1686, lean: STILL })
    const screen: ScreenPoint = projectPoint(ground, camera)

    expect(ground[1]).toBeCloseTo(0)
    expect(screen.x).toBeCloseTo(0.5 + 188 / 1024)
    expect(screen.y).toBeCloseTo((900 + 150) / 1686)
  })

  it('lowers the eye on a wide screen and leans less', () => {
    const lean = { x: 5, y: 1 }
    const tall = townCamera({ aspect: 0.5, lean })
    const wide = townCamera({ aspect: 2, lean })

    expect(tall.place[0]).toBeCloseTo(126)
    expect(wide.place[0]).toBeCloseTo(63)
    expect(wide.place[1]).toBeLessThan(Number(tall.place[1]))
  })
})

describe('the light of the week', () => {
  it('turns the sun, then raises the moon', () => {
    const [morning, noon, evening, night, last] = [0, 0.3, 0.7, 0.9, 1.2].map(
      (hour) => townLightAt(hour),
    )

    expect(morning?.towardsSun[2]).toBeLessThan(0)
    expect(noon?.towardsSun[1]).toBeGreaterThan(0.8)
    expect(evening?.towardsSun[1]).toBeLessThan(0.1)
    expect(night?.towardsSun[1]).toBeGreaterThan(0.05)
    expect(last?.towardsSun[1]).toBeGreaterThan(0.19)
    expect(night?.night).toBeGreaterThan(0.5)
  })

  it('keeps the sky of a town, darker in the evening', () => {
    const townAir = {
      skyColour: [0.4, 0.2, 0.1],
      hazeColour: [0.8, 0.4, 0.2],
      heat: 1,
      openness: 1,
      cloudTint: 0,
    } satisfies TownAir

    const noon = townLightAt(0.3, townAir)
    const night = townLightAt(1, townAir)

    expect(noon.skyColour).toEqual(townAir.skyColour)
    expect(noon.hazeColour).toEqual(townAir.hazeColour)
    expect(night.skyColour[0]).toBeLessThan(0.3)
  })

  it('draws the shadows away from the light, never too long', () => {
    const light = townLightAt(0.7)
    const towardsSun = [-1, 0, 0]
    const flat = { ...light, towardsSun }

    const [, away] = shadowCast(light)
    const [across, least] = shadowCast(flat)

    expect(away).toBeCloseTo(-1.21)
    expect(across).toBeCloseTo(0.825)
    expect(least).toBeCloseTo(0.2)
  })
})

describe('the buildings', () => {
  it('sorts them from the farthest and keeps the known ones', () => {
    const unknown = { id: 99, site: 'nowhere', artKey: 'castle' }
    const missing = { id: 98, site: 'grail', artKey: 'missing' }

    const items = plan([HALL, FORT, GATE, unknown, missing])

    expect(items.map(({ name }) => name)).toEqual([
      'dwellingUpLvl7',
      'cliff',
      'castle',
      'capitol',
    ])
  })

  it('shows no cliff without its picture', () => {
    const { castle } = AREAS
    const withoutCliff = castle ? { castle } : {}

    const items: readonly TownItem[] = planTown([FORT], SCENERY, withoutCliff)

    expect(items).toHaveLength(1)
  })

  it('lights a lamp only where a building has one', () => {
    const lamps = lampsIn(plan([HALL, GATE]), SCENERY)

    expect(lamps).toHaveLength(1)
    expect(lamps[0]?.reach).toBeGreaterThan(240)
  })

  it('raises a single new building and brightens the chosen one', () => {
    const growth: Growth.TownGrowth = createTownGrowth()
    const before = plan([HALL])
    const after = plan([HALL, FORT])

    const first = growth.step(before, 13, 0.1)
    const second = growth.step(after, 13, 0.8)

    const fort = after.findIndex(({ name }) => name === 'castle')
    const hall = after.findIndex(({ name }) => name === 'capitol')

    expect(first.every(({ built }) => built === 1)).toBe(true)
    expect(second[fort]?.built).toBeCloseTo(0.5)
    expect(second[hall]?.built).toBe(1)
    expect(second[hall]?.glow).toBeGreaterThan(0.9)
    expect(second[fort]?.glow).toBe(0)
  })
})

describe('the numbers sent to the graphics card', () => {
  const light = townLightAt(0.3)
  const camera = townCamera({ aspect: 0.5, lean: STILL })
  const items = plan([HALL, TAVERN, GATE])
  const lamps = lampsIn(items, SCENERY)
  const scene = { camera, light, lamps, items }

  it('packs the camera, the light and at most six lamps', () => {
    const many = Array.from({ length: 8 }, () => lamps[0])

    const high: Float32Array = packScene({
      ...scene,
      lamps: many,
      time: 4,
      isHigh: true,
    })
    const plain: Float32Array = packScene({ ...scene, time: 4, isHigh: false })

    expect(high).toHaveLength(88)
    expect(high[3]).toBe(4)
    expect(high[11]).toBe(1)
    expect(plain[11]).toBe(0)
    expect(high[63]).toBeGreaterThan(0)
    expect(plain[63]).toBe(0)
  })

  it('packs each building with its kind and its state', () => {
    const states = [{ built: 0.5, glow: 0.25 }]

    const numbers: Float32Array = packItems({ scene, states })

    expect(numbers).toHaveLength(items.length * 12)
    expect(numbers[3]).toBe(2)
    expect(numbers[6]).toBe(0.5)
    expect(numbers[7]).toBe(0.25)
    expect(numbers[18]).toBe(1)
    expect(numbers[19]).toBe(0)
  })

  it('adds smoke over the chimneys and fireflies at night', () => {
    const night = { ...scene, light: townLightAt(1) }

    const byDay: Float32Array = sparksOf(scene, SCENERY, 2)
    const byNight: Float32Array = sparksOf(night, SCENERY, 2)

    expect(byDay).toHaveLength((14 + 70) * 8)
    expect(byDay[14 * 8 + 3]).toBe(5)
    expect(byNight[14 * 8 + 3]).toBe(7)
  })
})

describe('the buttons of the buildings', () => {
  function measure(label: string): number {
    return label.length * 6
  }

  it('covers each building and keeps the names apart', () => {
    const near = { ...HALL, id: 77, site: 'fort', artKey: 'castle' }
    const buildings = [HALL, FORT, near, GATE].map((building) => ({
      ...building,
      label: `Building ${building.id}`,
    }))
    const size = { width: 390, height: 844, measure }

    const targets = placeButtons(buildings, size, SCENERY, AREAS)

    const [, first, second] = targets.map(
      ({ hit: touchBox, labelTop }) => touchBox.y + labelTop,
    )
    const sizes = targets.map(({ hit: touchBox }) =>
      Math.min(touchBox.w, touchBox.h),
    )

    expect(targets).toHaveLength(4)
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44)
    expect(Number(first) - Number(second)).toBeCloseTo(14)
  })

  it('leaves the names at the top and skips the unknown buildings', () => {
    const flat = { width: 800, height: 60, measure }
    const buildings = [
      { ...FORT, label: 'First' },
      { ...FORT, id: 78, label: 'Second' },
      { ...FORT, id: 79, label: 'Third' },
      { ...FORT, id: 80, label: 'Fourth' },
      { ...FORT, id: 81, label: 'Fifth' },
      { id: 1, site: 'nowhere', artKey: 'castle', label: 'Unknown' },
    ]

    const targets = placeButtons(buildings, flat, SCENERY, AREAS)

    expect(targets).toHaveLength(5)
  })
})
