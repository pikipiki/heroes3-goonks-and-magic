import { describe, expect, it } from 'vitest'

import {
  createMapPitch,
  mapCamera,
} from '../../generated/web/relief/map/map-camera.mjs'
import { createMapGlide } from '../../generated/web/relief/map/map-glide.mjs'
import {
  heroLamps,
  mapLightAt,
} from '../../generated/web/relief/map/map-light.mjs'
import { mapShadow } from '../../generated/web/relief/map/map-shadow.mjs'
import {
  mapGroundAt,
  pickMapPlace,
} from '../../generated/web/relief/map/map-picking.mjs'
import {
  arrangeThings,
  fadeThings,
  hidingThings,
  NUMBERS_PER_THING,
  packThings,
  thingBox,
} from '../../generated/web/relief/map/map-things.mjs'
import { projectPoint } from '../../generated/web/relief/maths/projection.mjs'
import { createSprite, createThing, KIND } from './relief/map-fixtures.mts'

import type { ScreenPoint } from '../../src/browser/relief/contracts/relief.types.mts'
import type { MapGlide } from '../../src/browser/relief/map/map-glide.types.mts'
import type { MapPitch } from '../../src/browser/relief/map/map-camera.types.mts'
import type { MapThings } from '../../src/browser/relief/map/map-world.types.mts'

const CENTRE = { x: 1024, y: 1024 }
const VIEW = { centre: CENTRE, span: 400, aspect: 0.6, pitch: 51 }
const HERO = KIND.hero + KIND.active
const NO_OPACITY = new Map<number, number>()
const CAMERA = mapCamera(VIEW)

function pitchFor({ isWide = false, isHidden = false, elapsed = 9 } = {}) {
  const pitchOf: MapPitch = createMapPitch()

  return pitchOf({ isWide, isHidden, tilt: 'low', elapsed })
}

describe('the camera of the map', () => {
  it('looks at the hero, at the asked distance', () => {
    const middle = projectPoint([CENTRE.x, 0, CENTRE.y], CAMERA)
    const side = projectPoint([CENTRE.x + 200, 0, CENTRE.y], CAMERA)

    expect(middle.x).toBeCloseTo(0.5)
    expect(middle.y).toBeCloseTo(0.5)
    expect(side.x).toBeCloseTo(1)
  })

  it('keeps the zoom within its limits', () => {
    const near = mapCamera({ ...VIEW, span: 1 })
    const nearest = mapCamera({ ...VIEW, span: 120 })
    const distant = mapCamera({ ...VIEW, span: 9000 })
    const farthest = mapCamera({ ...VIEW, span: 1100 })

    expect(near.place).toEqual(nearest.place)
    expect(distant.place).toEqual(farthest.place)
  })

  it('looks from higher above on a wide screen', () => {
    expect(pitchFor({ isWide: true })).toBeGreaterThan(pitchFor())
  })

  it('rises slowly when a building hides the hero', () => {
    const pitchOf: MapPitch = createMapPitch()
    const view = { isWide: false, elapsed: 0.1 }
    const start = pitchOf({ ...view, tilt: 'low', isHidden: false })
    const soon = pitchOf({ ...view, tilt: 'low', isHidden: true })
    const later = pitchOf({ ...view, tilt: 'low', isHidden: true, elapsed: 60 })

    expect(soon).toBeGreaterThan(start)
    expect(soon - start).toBeLessThan(3)
    expect(later - start).toBeCloseTo(9)
  })
})

describe('the objects of the map', () => {
  it('lays the flat ones down and sorts the others from far to near', () => {
    const sprites = new Map([
      [0, createSprite()],
      [1, createSprite(0, 0)],
    ])
    const thing = { sprite: 0, left: 0, opacity: 1, kind: 0 }
    const { flat, standing }: MapThings = arrangeThings(
      [
        { ...thing, name: 1, upper: 90 },
        { ...thing, name: 2, upper: 10 },
        { ...thing, name: 2, upper: 30 },
        { ...thing, name: 3, upper: 0, kind: KIND.flat },
        { ...thing, name: 4, upper: 0, sprite: 1 },
        { ...thing, name: 5, upper: 0, sprite: 9 },
      ],
      (name: number) => sprites.get(name),
    )

    expect(flat.map(({ name }) => name)).toEqual([3])
    expect(standing.map(({ name }) => name)).toEqual([2, 2, 1])
    expect(standing.map(({ foot }) => foot.y)).toEqual([62, 62, 122])
  })

  it('lays a river mouth on the ground', () => {
    const lying = { ...createSprite(), isLying: true }
    const { flat, standing }: MapThings = arrangeThings(
      [{ name: 1, sprite: 0, left: 0, upper: 0, opacity: 1, kind: 0 }],
      () => lying,
    )
    const numbers = packThings(flat, NO_OPACITY)

    expect(standing).toHaveLength(0)
    expect(numbers.at(-1)).toBe(1)
  })

  it('makes what hides the active hero clear, little by little', () => {
    const hero = createThing({ kind: HERO })
    const tower = createThing({
      name: 9,
      sprite: createSprite(64, 96),
      foot: { x: 1024, y: 1060 },
      flat: { x: 992, y: 964 },
    })
    const standing = [hero, tower]
    const hiding = hidingThings(standing, CAMERA)
    const soon = fadeThings(standing, hiding, NO_OPACITY, 0.1)
    const later = fadeThings(standing, hiding, soon, 9)

    expect([...hiding]).toEqual([9])
    expect(soon.get(9)).toBeLessThan(1)
    expect(later.get(9)).toBeCloseTo(0.24)
    expect(later.get(7)).toBe(1)
  })

  it('packs the path apart from the other objects', () => {
    const path = createThing({ name: 3, kind: KIND.path, opacity: 0.5 })
    const numbers = packThings([createThing(), path], new Map([[7, 0.25]]))
    const lastRow = NUMBERS_PER_THING - 2

    expect(numbers).toHaveLength(2 * NUMBERS_PER_THING)
    expect(numbers[2]).toBe(0.25)
    expect(numbers[lastRow]).toBe(0)
    expect(numbers[NUMBERS_PER_THING + 2]).toBe(0.5)
    expect(numbers[NUMBERS_PER_THING + lastRow]).toBe(1)
  })
})

describe('the walk of the heroes', () => {
  it('follows a hero smoothly and leaves the buildings in place', () => {
    const glide: MapGlide = createMapGlide()
    const hero = createThing({ kind: KIND.hero })
    const flag = createThing({ kind: KIND.hero, foot: { x: 1030, y: 1040 } })
    const house = createThing({ name: 2 })

    glide.move([hero, flag, house])
    glide.advance(0.02)

    const next = createThing({
      kind: KIND.hero,
      foot: { x: 1056, y: 1040 },
      flat: { x: 1040, y: 1008 },
    })
    const moved = glide.move([next, house])
    const [shown, shownHouse] = moved

    expect(shown?.foot.x).toBeGreaterThan(1024)
    expect(shown?.foot.x).toBeLessThan(1056)
    expect(shown?.flat.x).toBeCloseTo((shown?.foot.x ?? 0) - 16)
    expect(shownHouse).toBe(house)
  })

  it('jumps at once to a faraway place', () => {
    const glide: MapGlide = createMapGlide()

    glide.follow('centre', CENTRE)
    glide.advance(0.01)

    expect(glide.follow('centre', { x: 5000, y: 40 })).toEqual({
      x: 5000,
      y: 40,
    })

    glide.forget()

    expect(glide.follow('centre', CENTRE)).toEqual(CENTRE)
  })
})

describe('the light of the map', () => {
  it('turns the shadows with the days of the week', () => {
    const noon = mapLightAt(3)
    const night = mapLightAt(7)

    expect(mapShadow(noon)).not.toEqual(mapShadow(night))
    expect(night).not.toEqual(noon)
  })

  it('gives one lamp to each hero, six at most', () => {
    const heroes = Array.from({ length: 9 }, (_unused, name) =>
      createThing({ name, kind: KIND.hero }),
    )

    expect(heroLamps([createThing()])).toHaveLength(0)
    expect(heroLamps(heroes.slice(0, 1).concat(heroes[0] ?? []))).toHaveLength(
      1,
    )
    expect(heroLamps(heroes)).toHaveLength(6)
  })
})

describe('a touch on the map', () => {
  const thing = createThing()
  const shape = thingBox(thing, CAMERA)
  const middle = {
    x: (shape.left + shape.right) / 2,
    y: (shape.top + shape.bottom) / 2,
  }

  it('finds the touched building at its place on the usual map', () => {
    const place: ScreenPoint | undefined = pickMapPlace(
      middle,
      CAMERA,
      [thing],
      NO_OPACITY,
    )

    expect(Math.abs((place?.x ?? 0) - 1024)).toBeLessThan(2)
    expect(Math.abs((place?.y ?? 0) - 1024)).toBeLessThan(2)
  })

  it('goes through clear pixels and faded buildings to the ground', () => {
    const ground = mapGroundAt(middle, CAMERA)
    const empty = createSprite(32, 32, new Uint8Array(32 * 32 * 4))
    const hollow = createThing({ sprite: empty })
    const short = createThing({
      sprite: createSprite(32, 32, new Uint8Array(4)),
    })
    const faded = new Map([[7, 0.3]])

    expect(ground).toBeDefined()
    expect(pickMapPlace(middle, CAMERA, [hollow], NO_OPACITY)).toEqual(ground)
    expect(pickMapPlace(middle, CAMERA, [short], NO_OPACITY)).toEqual(ground)
    expect(pickMapPlace(middle, CAMERA, [thing], faded)).toEqual(ground)
    expect(pickMapPlace({ x: 0.02, y: 0.5 }, CAMERA, [thing], faded)).toEqual(
      mapGroundAt({ x: 0.02, y: 0.5 }, CAMERA),
    )
    expect(
      pickMapPlace({ x: 0.02, y: 0.5 }, CAMERA, [thing], NO_OPACITY),
    ).toEqual(mapGroundAt({ x: 0.02, y: 0.5 }, CAMERA))
  })

  it('finds nothing in the sky', () => {
    const lowCamera = mapCamera({ ...VIEW, pitch: 2 })

    expect(mapGroundAt({ x: 0.5, y: 0 }, lowCamera)).toBeUndefined()
  })
})
