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
import { createPaper } from './relief/paper-fixtures.mts'
import { stubPictures } from './relief/picture-fixtures.mts'
import {
  FORT,
  GATE,
  HALL,
  SCENERY,
  SHEET,
  TAVERN,
} from './relief/town-fixtures.mts'

import type { ReliefPainter } from '../../src/browser/relief/contracts/graphics.types.mts'
import type * as Castle from '../../src/browser/relief/town/lands/castle-land.mts'
import type { TownFiles } from '../../src/browser/relief/town/town-pictures.types.mts'
import type { SceneMoment } from '../../src/browser/relief/contracts/relief.types.mts'
import type {
  TownModel,
  TownReading,
} from '../../src/browser/relief/contracts/town.types.mts'

const { CASTLE_LAND } = await vi.importActual<typeof Castle>(
  '../../generated/web/relief/town/lands/castle-land.mjs',
)
const PAPER_SIZE = { width: 256, height: 256 }
const BUILDING_FILES = {
  buildings: 'relief/buildings.webp',
  relief: 'relief/relief.webp',
  windows: 'relief/windows.png',
  shape: 'relief/shape.png',
}
const FILES: TownFiles = {
  ...BUILDING_FILES,
  backdrop: 'relief/backdrop.webp',
  portrait: 'town/portrait.webp',
  far: 'relief/far.webp',
  farShape: 'relief/far-shape.png',
  land: 'relief/land.png',
}
const MODEL: TownModel = {
  scenery: SCENERY,
  sheet: SHEET,
  land: CASTLE_LAND,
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
  createFakePage(() => createPaper(PAPER_SIZE).context)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function openTown(model = MODEL, files = FILES) {
  const { context, named } = createFakeContext()
  let reading = TOWN

  function read(): TownReading {
    return reading
  }

  const painter: ReliefPainter = await createTownPainter(
    createGraphics(context),
    { files, model, read, isCalm: false, quality: 'high' },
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
    expect(asked).toHaveLength(9)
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

    expect(asked).toHaveLength(9)
    expect(before).not.toContain(5)
    expect(after).toContain(5)
  })

  it('grows a lighter land only when the quality changes', async () => {
    stubPictures()

    const { painter, named } = await openTown()

    painter.resize({ width: 300, height: 600 }, 'high')
    painter.paint(MOMENT)
    painter.paint(MOMENT)

    const before = named('deleteVertexArray').length

    painter.resize({ width: 300, height: 600 }, 'light')

    const removed = named('deleteVertexArray').length

    expect(before).toBe(0)
    expect(removed).toBeGreaterThan(0)
  })

  it('paints a town without any distant land of its own', async () => {
    const asked = stubPictures()
    const files = { ...FILES, backdrop: undefined, far: undefined }

    const { painter, named } = await openTown(
      { ...MODEL, hasOwnFar: false },
      files,
    )

    painter.resize({ width: 300, height: 600 }, 'high')
    painter.paint(MOMENT)

    expect(asked).toHaveLength(7)
    expect(named('drawArraysInstanced').length).toBeGreaterThan(0)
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
