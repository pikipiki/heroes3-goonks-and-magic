import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createGraphics } from '../../generated/web/relief/graphics/graphics.mjs'
import {
  createTownPainter,
  leanOf,
  lookOf,
} from '../../generated/web/relief/town/town-painter.mjs'
import { townCamera } from '../../generated/web/relief/town/town-camera.mjs'
import { townLightAt } from '../../generated/web/relief/town/town-light.mjs'
import {
  createFakeContext,
  createFakePage,
} from './relief/graphics-fixtures.mts'
import { createFakePen, stubPictures } from './relief/picture-fixtures.mts'
import { FORT, GATE, HALL, SCENERY, TAVERN } from './relief/town-fixtures.mts'

import type { ReliefPainter } from '../../src/browser/relief/contracts/graphics.types.mts'
import type { SceneMoment } from '../../src/browser/relief/contracts/relief.types.mts'
import type { TownReading } from '../../src/browser/relief/contracts/town.types.mts'

function sceneryAddress(name: string): string {
  return `relief/${name}`
}

function buildingAddress(artKey: string): string {
  return `structures/${artKey}.webp`
}

const FILES = {
  portrait: 'castle/portrait-v1.webp',
  scenery: sceneryAddress,
  building: buildingAddress,
}
const MOMENT: SceneMoment = {
  time: 1,
  elapsed: 0.02,
  tilt: { x: 0.1, y: 0.2 },
  quality: 'high',
}
const TOWN: TownReading = {
  buildings: [GATE, FORT, HALL],
  weekday: 2,
  hovered: undefined,
}

beforeEach(() => {
  createFakePage((_kind, canvas) => createFakePen(canvas))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function openTown() {
  const { context, named } = createFakeContext()
  let reading = TOWN

  function read(): TownReading {
    return reading
  }

  const painter: ReliefPainter = await createTownPainter(
    createGraphics(context),
    { files: FILES, scenery: SCENERY, read, isCalm: false },
  )

  function change(changes: Partial<TownReading>): void {
    reading = { ...reading, ...changes }
    painter.paint(MOMENT)
  }

  return { painter, named, change }
}

describe('the painted town', () => {
  it('waits for its size, then draws every building', async () => {
    const asked = stubPictures()
    const { painter, named } = await openTown()
    const before = named('drawArraysInstanced').length

    painter.paint(MOMENT)

    expect(named('drawArraysInstanced')).toHaveLength(before)

    painter.resize({ width: 300, height: 600 }, 'high')
    painter.paint(MOMENT)
    painter.resize({ width: 600, height: 300 }, 'light')

    expect(named('drawArraysInstanced').length).toBeGreaterThan(before)
    expect(named('deleteFramebuffer').length).toBeGreaterThan(0)
    expect(asked).toContain('structures/capitol.webp')
  })

  it('loads the pictures again when a building appears', async () => {
    const asked = stubPictures()
    const { painter, named, change } = await openTown()

    painter.resize({ width: 300, height: 600 }, 'high')

    const before = named('deleteTexture').length

    change({ buildings: [GATE, FORT, HALL, TAVERN] })

    await vi.waitFor(() => {
      expect(named('deleteTexture')).toHaveLength(before + 4)
    })

    expect(asked).toContain('structures/tavern.webp')
  })

  it('keeps only the last change when two loads cross', async () => {
    const release: (() => void)[] = []
    let isSlow = false

    stubPictures((address) => {
      if (isSlow && address.includes('tavern')) {
        return new Promise((resolve) => {
          release.push(() => {
            resolve(true)
          })
        })
      }

      return Promise.resolve(true)
    })

    const { painter, named, change } = await openTown()

    painter.resize({ width: 300, height: 600 }, 'high')
    isSlow = true

    const before = named('deleteTexture').length

    change({ buildings: [GATE, TAVERN] })
    change({ buildings: [GATE] })

    await vi.waitFor(() => {
      expect(named('deleteTexture')).toHaveLength(before + 4)
    })

    release.forEach((finish) => {
      finish()
    })

    await vi.waitFor(() => {
      expect(named('deleteTexture')).toHaveLength(before + 8)
    })
  })

  it('reports a building whose picture is missing', async () => {
    const report = vi.spyOn(console, 'error').mockReturnValue(undefined)

    stubPictures((address) => Promise.resolve(!address.includes('tavern')))

    const { painter, change } = await openTown()

    painter.resize({ width: 300, height: 600 }, 'high')
    change({ buildings: [TAVERN] })

    await vi.waitFor(() => {
      expect(report).toHaveBeenCalledOnce()
    })
  })
})

describe('the look of the town', () => {
  it('sends the rays from the sun only when it faces the player', () => {
    const camera = townCamera({ aspect: 0.5, lean: { x: 0, y: 0 } })
    const morning = { camera, light: townLightAt(0), items: [], lamps: [] }
    const evening = { ...morning, light: townLightAt(0.7) }

    const hidden = lookOf(morning)
    const facing = lookOf(evening)

    expect(hidden.raysFrom).toEqual({ x: 0.1, y: 1.25 })
    expect(facing.raysFrom).not.toEqual(hidden.raysFrom)
    expect(facing.sharpSpan).toBe(0.42)
  })

  it('moves by itself unless the player prefers a calm screen', () => {
    const moment = { ...MOMENT, time: 3 }

    expect(leanOf(moment, true)).toEqual(moment.tilt)
    expect(leanOf(moment, false)).not.toEqual(moment.tilt)
  })
})
