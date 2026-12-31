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
import {
  FORT,
  GATE,
  HALL,
  SCENERY,
  SHEET,
  TAVERN,
} from './relief/town-fixtures.mts'

import type { ReliefPainter } from '../../src/browser/relief/contracts/graphics.types.mts'
import type { SceneMoment } from '../../src/browser/relief/contracts/relief.types.mts'
import type {
  TownModel,
  TownReading,
} from '../../src/browser/relief/contracts/town.types.mts'
import type { TownFiles } from '../../src/browser/relief/town/town-pictures.types.mts'

const FILES = {
  portrait: 'castle/portrait-v1.webp',
  backdrop: 'relief/backdrop.webp',
  far: 'relief/far.webp',
  farShape: 'relief/far-shape.png',
  land: 'relief/land.png',
  buildings: 'relief/buildings.webp',
  relief: 'relief/relief.webp',
  shape: 'relief/shape.png',
}
const WINDOWS = { ...SCENERY.windows, missing: { glass: 'M1 1L2 2Z' } }
const MODEL: TownModel = {
  scenery: { ...SCENERY, windows: WINDOWS },
  sheet: SHEET,
  hasOwnFar: true,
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

async function openTown(files: TownFiles = FILES) {
  const { context, named } = createFakeContext()
  let reading = TOWN

  function read(): TownReading {
    return reading
  }

  const painter: ReliefPainter = await createTownPainter(
    createGraphics(context),
    { files, model: MODEL, read, isCalm: false },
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
    expect(asked).toHaveLength(8)
  })

  it('shows a new building without loading anything more', async () => {
    const asked = stubPictures()
    const { painter, named, change } = await openTown()

    painter.resize({ width: 300, height: 600 }, 'high')
    painter.paint(MOMENT)

    const before = named('drawArraysInstanced').map((order) => order.at(-1))

    change({ buildings: [GATE, FORT, HALL, TAVERN] })

    const after = named('drawArraysInstanced')
      .slice(before.length)
      .map((order) => order.at(-1))

    expect(asked).toHaveLength(8)
    expect(before).not.toContain(5)
    expect(after).toContain(5)
  })

  it('takes the distant view from the portrait of the other towns', async () => {
    const asked = stubPictures()

    await openTown({ ...FILES, backdrop: undefined, far: undefined })

    expect(asked).toHaveLength(6)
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
