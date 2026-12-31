import { describe, expect, it } from 'vitest'

import { heroSpotIn } from '../../generated/web/relief/map/hero-spot.mjs'
import { mapCamera } from '../../generated/web/relief/map/map-camera.mjs'
import { packThings } from '../../generated/web/relief/map/map-things.mjs'
import { shapeOf } from '../../generated/web/relief/map/sprite-shape.mjs'
import {
  NUMBERS_PER_PUFF,
  packSmoke,
  ventOf,
} from '../../generated/web/relief/map/volcanoes.mjs'
import { createSprite, createThing, KIND } from './relief/map-fixtures.mts'

import type { HeroSpot } from '../../src/browser/relief/map/hero-spot.types.mts'
import type { SpriteShape } from '../../src/browser/relief/map/sprite-shape.types.mts'
import type { VolcanoVent } from '../../src/browser/relief/map/volcanoes.types.mts'

const VENT: VolcanoVent = { across: 10, height: 20, cutAt: 24, size: 1 }
const NO_OPACITY = new Map<number, number>()
const SCREEN = { width: 400, height: 800 }

describe('the volcanoes', () => {
  it('are known by the shape of their base', () => {
    const cone = createSprite()
    const shape: SpriteShape | undefined = shapeOf(cone)
    const code = shape?.code ?? 0
    const uncut = { ...VENT, cutAt: 0 }

    expect(ventOf(cone)).toBeUndefined()
    expect(ventOf(cone, new Map([[code, VENT]]))).toEqual({
      ...VENT,
      across: -6,
    })
    expect(ventOf(cone, new Map([[code, uncut]]))?.cutAt).toBe(0)
  })

  it('send their smoke from the crater', () => {
    const volcano = createThing({ sprite: { ...createSprite(), vent: VENT } })
    const smoke: Float32Array = packSmoke(
      [createThing(), volcano],
      new Map([[7, 0.5]]),
      3,
    )

    expect(smoke).toHaveLength(3 * NUMBERS_PER_PUFF)
    expect([...smoke.subarray(0, 6)]).toEqual([1024, 1040, 10, 20, 1, 0.5])
    expect(packSmoke([volcano], NO_OPACITY, 1)[5]).toBe(1)
  })

  it('lose the smoke painted above the crater', () => {
    const vented = { ...createSprite(), vent: VENT }
    const open = { ...createSprite(), vent: { ...VENT, cutAt: 0 } }
    const cuts = [vented, open].map((sprite) =>
      packThings([createThing({ sprite })], NO_OPACITY).at(-1),
    )

    expect(cuts).toEqual([24, 0])
  })
})

describe('the place kept clear around the hero', () => {
  const camera = mapCamera({
    centre: { x: 1024, y: 1024 },
    span: 400,
    aspect: 0.5,
    pitch: 51,
  })

  it('follows the active hero on the screen', () => {
    const hero = createThing({ kind: KIND.hero + KIND.active })
    const spot: HeroSpot = heroSpotIn([createThing(), hero], camera, SCREEN)

    expect(spot.across).toBeCloseTo(200)
    expect(spot.upward).toBeGreaterThan(300)
    expect(spot.radius).toBeGreaterThan(10)
  })

  it('is out of sight without a hero', () => {
    const spot: HeroSpot = heroSpotIn([createThing()], camera, SCREEN)

    expect(spot.across).toBeLessThan(0)
  })
})
