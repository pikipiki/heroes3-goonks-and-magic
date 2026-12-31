import { afterEach, describe, expect, it, vi } from 'vitest'

import { landKindOf } from '../../generated/web/battle-land-kinds.mjs'
import { battleCamera } from '../../generated/web/relief/battle/battle-camera.mjs'
import { createBattleLand } from '../../generated/web/relief/battle/battle-land.mjs'
import { createLandPasses } from '../../generated/web/relief/battle/land-passes.mjs'
import { battleLightAt } from '../../generated/web/relief/battle/battle-light.mjs'
import { drawCliff } from '../../generated/web/relief/nature/rocks.mjs'
import { FLORAS } from '../../generated/web/relief/nature/floras.mjs'
import { shapePoints } from '../../generated/web/relief/nature/land-forms.mjs'
import {
  BYTES_PER_POINT,
  LAND_MATERIALS,
  packLand,
} from '../../generated/web/relief/nature/land-pack.mjs'
import { createLandPen } from '../../generated/web/relief/nature/land-pen.mjs'
import { drawMaterial } from '../../generated/web/relief/nature/material-pictures.mjs'
import { createMaterialTexture } from '../../generated/web/relief/nature/material-texture.mjs'
import { sunRows } from '../../generated/web/relief/nature/sun-picture.mjs'
import { unitVector } from '../../generated/web/relief/nature/vectors.mjs'
import { WHOLE } from './relief/battle-fixtures.mts'
import { createFakeContext } from './relief/graphics-fixtures.mts'
import { createPaper } from './relief/paper-fixtures.mts'

import type { LandKind } from '../../src/browser/relief/contracts/battle.types.mts'
import type {
  LandMesh,
  LandPoint,
} from '../../src/browser/relief/nature/nature.types.mts'
import type {
  DayLight,
  Vector,
} from '../../src/browser/relief/contracts/relief.types.mts'

const KINDS: readonly LandKind[] = [
  'grass',
  'dirt',
  'sand',
  'snow',
  'swamp',
  'rough',
  'cave',
  'lava',
]
const NUMBERS_PER_POINT = BYTES_PER_POINT / 4
const FORT = { left: 400, right: 1020 }
const lightAt: (hour: number, land?: LandKind, isSiege?: boolean) => DayLight =
  battleLightAt
const OPEN = { isSiege: false, isWide: false, share: 0.3 }
const CAMERA = battleCamera({
  aspect: 0.6,
  lean: { x: 0, y: 0 },
  sight: WHOLE,
  isWide: false,
  isSiege: false,
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function landOf(kind: LandKind, changes: Partial<typeof OPEN> = {}): LandMesh {
  return createBattleLand({ kind, ...OPEN, ...changes })
}

function placesOf({ points }: LandMesh): readonly (readonly number[])[] {
  const numbers = new Float32Array(points)
  const count = numbers.length / NUMBERS_PER_POINT

  return Array.from({ length: count }, (_place, index) => {
    const start = index * NUMBERS_PER_POINT

    return [...numbers.subarray(start, start + 3)]
  })
}

describe('the land around the battle', () => {
  it.each(KINDS)('grows its own plants and rocks: %s', (kind) => {
    const land = landOf(kind)
    const places = placesOf(land)
    const largest = land.triangles.reduce(
      (most, corner) => Math.max(most, corner),
      0,
    )

    expect(places.length).toBeGreaterThan(1000)
    expect(places.flat().every(Number.isFinite)).toBe(true)
    expect(largest).toBeLessThan(places.length)
  })

  it('is the same at every opening', () => {
    const first = new Uint8Array(landOf('grass').points)
    const second = new Uint8Array(landOf('grass').points)

    expect(second).toEqual(first)
  })

  it('leaves the place of the walls free', () => {
    const siege = placesOf(landOf('cave', { isSiege: true, share: 1 }))
    const inside = siege.filter(([across = 0, , away = 0]) => {
      const isAcross = across > FORT.left + 200 && across < FORT.right - 200

      return isAcross && away > 200 && away < 400
    })

    expect(siege.length).toBeGreaterThan(0)
    expect(inside).toHaveLength(0)
  })

  it('sows less grass when seen from above or on a small phone', () => {
    const whole = landOf('grass', { share: 1 }).triangles.length
    const wide = landOf('grass', { share: 1, isWide: true })
    const light = landOf('grass').triangles.length

    expect(wide.triangles.length).not.toBe(whole)
    expect(light).toBeLessThan(whole)
  })

  it('follows the battlefield of the engine', () => {
    expect(landKindOf('core:snow_trees')).toBe('snow')
    expect(landKindOf('subterranean')).toBe('cave')
    expect(landKindOf('core:magic_plains')).toBe('grass')
    expect(landKindOf()).toBe('grass')
    expect(landKindOf('core:ship_to_ship')).toBeUndefined()
  })
})

function flatPlace(turn: number, descent: number): Vector {
  return [turn * 10, 0, descent * 10]
}

function createCanvas(): object {
  const size = { width: 256, height: 256 }
  const { context } = createPaper(size)

  function getContext(): object {
    return context
  }

  return { ...size, getContext }
}

function refuseContext(): null {
  return null
}

function refuseCanvas(): object {
  return { getContext: refuseContext }
}

describe('the shapes of the land', () => {
  it('closes a cliff at its highest point', () => {
    const brush = createLandPen(1)

    drawCliff(
      brush,
      { across: 0, away: 0 },
      { radius: 100, height: 200 },
      FLORAS.rough,
    )

    const heights = placesOf(packLand(brush)).map(([, height = 0]) => height)

    expect(Math.max(...heights)).toBeGreaterThan(150)
    expect(Math.max(...heights)).toBeLessThan(260)
  })

  it('gives each point of a shape its facing', () => {
    const points: readonly LandPoint[] = shapePoints({
      around: 4,
      along: 2,
      repeat: [1, 1],
      placeAt: flatPlace,
    })

    expect(points).toHaveLength(15)
    expect(points.every(({ facing }) => Math.abs(facing[1]) > 0.9)).toBe(true)
  })
})

describe('the directions of the land', () => {
  it('keeps an empty direction empty', () => {
    expect(unitVector([0, 0, 0])).toEqual([0, 0, 0])
    expect(unitVector([0, 0, 4])).toEqual([0, 0, 1])
  })
})

describe('the materials of the land', () => {
  it.each(LAND_MATERIALS)('draws its own picture: %s', (material) => {
    const { context, calls, named } = createPaper({ width: 256, height: 256 })

    Reflect.apply(drawMaterial, undefined, [context, material])

    expect(named('clearRect')).toHaveLength(1)
    expect(calls.length).toBeGreaterThan(20)
  })

  it('gives clear pixels the tone of the leaves around', () => {
    vi.stubGlobal('document', { createElement: createCanvas })

    const { context, named } = createFakeContext()

    Reflect.apply(createMaterialTexture, undefined, [context])

    const pictures = named('texSubImage3D').map((values) => values.at(-1))

    expect(pictures).toHaveLength(LAND_MATERIALS.length)
    expect(pictures[0]).toHaveProperty('0', 100)
    expect(pictures[0]).toHaveProperty('4', 80)
    expect(pictures[0]).toHaveProperty('7', 0)
  })

  it('says when the browser refuses a drawing canvas', () => {
    vi.stubGlobal('document', { createElement: refuseCanvas })

    const { context } = createFakeContext()

    expect(() => {
      Reflect.apply(createMaterialTexture, undefined, [context])
    }).toThrow('drawing canvas')
  })
})

describe('the sun over the land', () => {
  it('sees the middle of its view in the middle of its picture', () => {
    const rows: readonly (readonly number[])[] = sunRows([0, 0.6, 0.8], {
      centre: [10, 20, 30],
      breadth: 50,
      depth: 100,
    })
    const middle = rows.map(([across = 0, upward = 0, away = 0, start = 0]) => {
      const along = across * 10 + upward * 20

      return along + away * 30 + start
    })

    for (const part of middle) {
      expect(part).toBeCloseTo(0)
    }
  })

  it('draws the shade again only when the hour or the land changes', () => {
    vi.stubGlobal('document', { createElement: createCanvas })

    const { context, named } = createFakeContext()
    const passes = createLandPasses(context, {})
    const morning = lightAt(0.1)
    const evening = lightAt(0.8)
    const view = {
      kind: 'lava',
      isSiege: false,
      isWide: false,
      isHigh: false,
      camera: CAMERA,
      target: [WHOLE.x, 0, WHOLE.y],
      kept: [{ place: [100, 30, 300], radius: 40 }],
    }

    passes.follow(view, morning)
    passes.follow(view, morning)

    expect(named('drawElements')).toHaveLength(1)

    passes.follow(view, evening)
    passes.draw(view)

    expect(named('drawElements')).toHaveLength(3)

    const water = { ...view, kind: undefined }

    passes.follow(water, evening)
    passes.draw(water)

    expect(named('drawElements')).toHaveLength(4)
    expect(named('deleteVertexArray')).toHaveLength(2)
  })

  it('gives each land its own light', () => {
    const plain = lightAt(0.3, 'grass')
    const lava = lightAt(0.3, 'lava')
    const cave = lightAt(0.3, 'cave')
    const siege = lightAt(0.3, 'grass', true)

    expect(lava.skyColour[2]).toBeLessThan(plain.skyColour[2])
    expect(cave.sunColour[0]).toBeLessThan(plain.sunColour[0])
    expect(siege.towardsSun).not.toEqual(plain.towardsSun)
  })
})
