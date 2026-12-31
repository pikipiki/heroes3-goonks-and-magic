import type {
  PlacedSprite,
  PlacedThing,
} from '../../../src/browser/relief/map/map-world.types.mts'

type Numbers = readonly number[]

export interface PacketParts {
  readonly version?: number
  readonly generation?: number
  readonly adventure?: number
  readonly level?: number
  readonly centre?: Numbers
  readonly corner?: Numbers
  readonly things?: readonly Numbers[]
  readonly sprites?: readonly Numbers[]
  readonly chunks?: readonly Numbers[]
  readonly tiles?: Uint8Array
  readonly pixels?: Uint8Array
}

const WINDOW = 64
const CHUNK_BYTES = 256 * 256 * 4
const SPRITE_BYTES = 32 * 32 * 4

export const KIND = { flat: 1, hero: 2, active: 4, path: 8, creature: 16 }
export const CHUNK_PIXELS = new Uint8Array(CHUNK_BYTES).fill(90)
export const SPRITE_PIXELS = new Uint8Array(SPRITE_BYTES).fill(255)

function bytesOf(numbers: Numbers): Uint8Array {
  return new Uint8Array(Int32Array.from(numbers).buffer)
}

export function createPacket({
  version = 1,
  generation = 1,
  adventure = 1,
  level = 0,
  centre = [1024, 1024],
  corner = [0, 0],
  things = [],
  sprites = [],
  chunks = [],
  tiles = new Uint8Array(WINDOW * WINDOW).fill(1),
  pixels = new Uint8Array(0),
}: PacketParts = {}): ArrayBuffer {
  const place = [WINDOW, WINDOW, level, ...centre, ...corner]
  const counts = [things.length, sprites.length, chunks.length, tiles.length]
  const parts = [
    bytesOf([version, generation, adventure, ...place, ...counts]),
    bytesOf(things.flat()),
    bytesOf(sprites.flat()),
    bytesOf(chunks.flat()),
    tiles,
    pixels,
  ]
  const length = parts.reduce((total, part) => total + part.length, 0)
  const packet = new Uint8Array(length)
  let start = 0

  for (const part of parts) {
    packet.set(part, start)
    start += part.length
  }

  return packet.buffer
}

export function createWorldPacket(parts: PacketParts = {}): ArrayBuffer {
  const pixels = new Uint8Array(SPRITE_BYTES + CHUNK_BYTES)

  pixels.set(SPRITE_PIXELS)
  pixels.set(CHUNK_PIXELS, SPRITE_BYTES)

  return createPacket({
    things: [
      [7, 0, 1008, 1008, 1040, 1040, 255, KIND.hero + KIND.active],
      [8, 0, 1040, 1008, 1072, 1040, 255, KIND.flat],
    ],
    sprites: [[0, 32, 32, 0]],
    chunks: [[4, 4, SPRITE_BYTES]],
    pixels,
    ...parts,
  })
}

export function createSprite(
  width = 32,
  height = 32,
  pixels = new Uint8Array(width * height * 4).fill(255),
): PlacedSprite {
  const area = { x: 0, y: 0, w: width + 2, h: height + 2 }

  return { name: 0, width, height, pixels, area, layer: 0, isLying: false }
}

export function createThing(changes: Partial<PlacedThing> = {}): PlacedThing {
  const foot = { x: 1024, y: 1040 }
  const flat = { x: 1008, y: 1008 }
  const sprite = createSprite()

  return { name: 7, sprite, foot, flat, opacity: 1, kind: 0, ...changes }
}
