import { describe, expect, it } from 'vitest'

import { createGroundChunks } from '../../generated/web/relief/map/ground-chunks.mjs'
import { readMapPacket } from '../../generated/web/relief/map/map-packet.mjs'
import { slotOf } from '../../generated/web/relief/map/map-space.mjs'
import { createMapWorld } from '../../generated/web/relief/map/map-world.mjs'
import {
  createSpriteAtlas,
  multiplyByAlpha,
} from '../../generated/web/relief/map/sprite-atlas.mjs'
import { createShelves } from '../../generated/web/relief/map/sprite-shelves.mjs'
import { packTiles } from '../../generated/web/relief/map/tile-picture.mjs'
import { createFakeContext } from './relief/graphics-fixtures.mts'
import {
  CHUNK_PIXELS,
  createPacket,
  createWorldPacket,
  KIND,
} from './relief/map-fixtures.mts'

import type {
  MapPacket,
  SpriteAtlas,
} from '../../src/browser/relief/map/map-world.types.mts'

const NO_PIXELS = new Uint8Array(0)

function always(): boolean {
  return true
}

function openWorld() {
  const { context, named } = createFakeContext()

  const world = createMapWorld(context)

  return { world, named }
}

describe('the picture of the map sent by the engine', () => {
  it('gives the objects, the drawings and the ground', () => {
    const packet: MapPacket | undefined = readMapPacket(
      createWorldPacket({ level: 1 }),
    )

    expect(packet).toMatchObject({
      generation: 1,
      isAdventure: true,
      level: 1,
      centre: { x: 1024, y: 1024 },
    })
    expect(packet?.things[0]).toEqual({
      name: 7,
      sprite: 0,
      left: 1008,
      upper: 1008,
      opacity: 1,
      kind: KIND.hero + KIND.active,
    })
    expect(packet?.sprites[0]?.pixels[0]).toBe(255)
    expect(packet?.chunks[0]?.pixels[0]).toBe(90)
  })

  it('refuses another version', () => {
    expect(readMapPacket(createPacket({ version: 9 }))).toBeUndefined()
  })
})

describe('the drawings kept by the graphics card', () => {
  it('fills a shelf, then the next one, then another page', () => {
    const { place } = createShelves(10)
    const size = { width: 6, height: 5 }

    expect(place(size)).toEqual({ x: 0, y: 0, layer: 0 })
    expect(place(size)).toEqual({ x: 0, y: 5, layer: 0 })
    expect(place(size)).toEqual({ x: 0, y: 0, layer: 1 })
  })

  it('darkens the clear edges like the graphics card expects', () => {
    const pixels = Uint8Array.from([200, 100, 50, 51, 9, 8, 7, 255])

    expect([...multiplyByAlpha(pixels)]).toEqual([40, 20, 10, 51, 9, 8, 7, 255])
  })

  it('adds a page when the first one is full and keeps every drawing', () => {
    const { context, named } = createFakeContext()
    const { addSprites, spriteOf }: SpriteAtlas = createSpriteAtlas(context)
    const pixels = Uint8Array.from([1, 2, 3, 255])

    addSprites([])
    addSprites([{ name: 1, width: 2000, height: 1200, pixels }])
    addSprites([{ name: 2, width: 2000, height: 1200, pixels }])

    expect(spriteOf(1)?.layer).toBe(0)
    expect(spriteOf(2)?.layer).toBe(1)
    expect(named('texStorage3D').map((values) => values.at(-1))).toEqual([1, 2])
    expect(named('texSubImage3D')).toHaveLength(3)
  })

  it('starts again when the engine numbers its drawings again', () => {
    const { context } = createFakeContext()
    const { addSprites, spriteOf }: SpriteAtlas = createSpriteAtlas(context)
    const size = { width: 0, height: 0, pixels: NO_PIXELS }

    addSprites([
      { ...size, name: 0 },
      { ...size, name: 1 },
    ])
    addSprites([{ ...size, name: 0 }])

    expect(spriteOf(0)).toBeDefined()
    expect(spriteOf(1)).toBeUndefined()
  })
})

describe('the ground of the map', () => {
  it('uses the same places again as the view moves', () => {
    const { context } = createFakeContext()
    const { addChunks, hasChunk, forget } = createGroundChunks(context)
    const chunk = { column: 1, line: 2, pixels: CHUNK_PIXELS }

    addChunks(0, [])
    addChunks(0, [chunk])

    expect(slotOf(-1)).toBe(7)
    expect(hasChunk(0, 1, 2)).toBe(true)
    expect(hasChunk(1, 1, 2)).toBe(false)

    addChunks(0, [{ ...chunk, column: 9 }])

    expect(hasChunk(0, 1, 2)).toBe(false)

    forget()

    expect(hasChunk(0, 9, 2)).toBe(false)
  })

  it('marks water, lava, the range of a spell and the exchanges', () => {
    const tiles = Uint8Array.from([0, 1, 3, 5, 9, 17, 33])
    const pixels = packTiles({
      tiles,
      corner: { x: 0, y: 0 },
      hasGround: always,
    })
    const cells = Array.from(tiles, (_kinds, index) => [
      ...pixels.subarray(index * 4, (index + 1) * 4),
    ])

    expect(cells).toEqual([
      [0, 0, 0, 0],
      [255, 0, 0, 0],
      [255, 150, 255, 0],
      [255, 128, 0, 0],
      [255, 0, 255, 0],
      [255, 0, 0, 128],
      [255, 0, 0, 255],
    ])
  })
})

describe('the world shown in 3D', () => {
  it('waits for all the nearby ground', () => {
    const { world } = openWorld()
    const chunks = [0, 1, 2, 3, 4, 5].map((column) => [column, 0, 4096])

    world.receive(createWorldPacket({ chunks }))

    expect(world.read().view).toBe('loading')

    world.receive(createWorldPacket())

    expect(world.read().view).toBe('relief')
    expect(world.read().things.standing).toHaveLength(1)
    expect(world.read().things.flat).toHaveLength(1)

    world.receive(createWorldPacket({ chunks }))

    expect(world.read().view).toBe('relief')
  })

  it('returns to the usual map for another view or another version', () => {
    const { world } = openWorld()

    world.receive(createWorldPacket())
    world.receive(createPacket({ adventure: 0 }))

    expect(world.read().view).toBe('flat')

    world.receive(createPacket({ version: 9 }))

    expect(world.read().view).toBe('flat')
  })

  it('forgets the former pictures when the map opens again', () => {
    const { world } = openWorld()

    world.receive(createWorldPacket())
    world.receive(
      createPacket({
        generation: 2,
        things: [[7, 0, 0, 0, 32, 32, 255, 0]],
      }),
    )

    expect(world.read().things.standing).toHaveLength(0)
  })
})
