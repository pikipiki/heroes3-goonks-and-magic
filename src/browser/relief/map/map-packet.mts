import { CHUNK_PIXELS } from './map-space.mjs'
import type {
  MapChunk,
  MapPacket,
  MapSprite,
  MapThing,
} from './map-world.types.mjs'

const VERSION = 1
const NUMBER_BYTES = 4
const PIXEL_BYTES = 4
const HEADER_NUMBERS = 14
const THING_NUMBERS = 8
const SPRITE_NUMBERS = 4
const CHUNK_NUMBERS = 3
const OPAQUE = 255
const CHUNK_BYTES = CHUNK_PIXELS * CHUNK_PIXELS * PIXEL_BYTES

function rowsOf(numbers: Int32Array, length: number): readonly Int32Array[] {
  const count = numbers.length / length

  return Array.from({ length: count }, (_unused, index) =>
    numbers.subarray(index * length, (index + 1) * length),
  )
}

function thingOf(numbers: Int32Array): MapThing {
  const [name = 0, sprite = 0, left = 0, upper = 0, , , alpha = 0, kind = 0] =
    numbers
  const opacity = alpha / OPAQUE

  return { name, sprite, left, upper, opacity, kind }
}

function spriteOf(numbers: Int32Array, allPixels: Uint8Array): MapSprite {
  const [name = 0, width = 0, height = 0, start = 0] = numbers
  const finish = start + width * height * PIXEL_BYTES
  const pixels = allPixels.subarray(start, finish)

  return { name, width, height, pixels }
}

function chunkOf(numbers: Int32Array, allPixels: Uint8Array): MapChunk {
  const [column = 0, line = 0, start = 0] = numbers
  const pixels = allPixels.subarray(start, start + CHUNK_BYTES)

  return { column, line, pixels }
}

export function readMapPacket(packet: ArrayBuffer): MapPacket | undefined {
  const header = new Int32Array(packet, 0, HEADER_NUMBERS)
  const [version, generation = 0, adventure = 0, , , level = 0] = header
  const [, , , , , , across = 0, down = 0, column = 0, line = 0] = header
  const [thingCount = 0, spriteCount = 0, chunkCount = 0, tileBytes = 0] =
    header.subarray(-NUMBER_BYTES)

  if (version !== VERSION) {
    return undefined
  }

  let start = HEADER_NUMBERS * NUMBER_BYTES

  function take(count: number, length: number): readonly Int32Array[] {
    const numbers = new Int32Array(packet, start, count * length)

    start += numbers.byteLength

    return rowsOf(numbers, length)
  }

  const thingRows = take(thingCount, THING_NUMBERS)
  const spriteRows = take(spriteCount, SPRITE_NUMBERS)
  const chunkRows = take(chunkCount, CHUNK_NUMBERS)
  const tiles = new Uint8Array(packet, start, tileBytes)
  const allPixels = new Uint8Array(packet, start + tileBytes)
  const things = thingRows.map(thingOf)
  const sprites = spriteRows.map((numbers) => spriteOf(numbers, allPixels))
  const chunks = chunkRows.map((numbers) => chunkOf(numbers, allPixels))

  const isAdventure = adventure === 1
  const centre = { x: across, y: down }
  const corner = { x: column, y: line }

  return {
    generation,
    isAdventure,
    level,
    centre,
    corner,
    things,
    sprites,
    chunks,
    tiles,
  }
}
