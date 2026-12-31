import {
  CHUNK_PIXELS,
  CHUNKS_ACROSS,
  GROUND_PIXELS,
  slotOf,
} from './map-space.mjs'
import type { GroundChunks, MapChunk } from './map-world.types.mjs'

const LEVELS = 6

function createGround(context: WebGL2RenderingContext): WebGLTexture {
  const { TEXTURE_2D: kind, REPEAT, LINEAR } = context
  const texture = context.createTexture()

  context.bindTexture(kind, texture)
  context.texStorage2D(
    kind,
    LEVELS,
    context.RGBA8,
    GROUND_PIXELS,
    GROUND_PIXELS,
  )
  context.texParameteri(
    kind,
    context.TEXTURE_MIN_FILTER,
    context.LINEAR_MIPMAP_LINEAR,
  )
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_WRAP_S, REPEAT)
  context.texParameteri(kind, context.TEXTURE_WRAP_T, REPEAT)

  return texture
}

function placeName(level: number, column: number, line: number): string {
  return `${level}:${column}:${line}`
}

function slotIndex(column: number, line: number): number {
  return slotOf(line) * CHUNKS_ACROSS + slotOf(column)
}

export function createGroundChunks(
  context: WebGL2RenderingContext,
): GroundChunks {
  const { TEXTURE_2D: kind } = context
  const texture = createGround(context)
  const slots = new Map<number, string>()

  function send({ column, line, pixels }: MapChunk): void {
    context.texSubImage2D(
      kind,
      0,
      slotOf(column) * CHUNK_PIXELS,
      slotOf(line) * CHUNK_PIXELS,
      CHUNK_PIXELS,
      CHUNK_PIXELS,
      context.RGBA,
      context.UNSIGNED_BYTE,
      pixels,
    )
  }

  function addChunks(level: number, chunks: readonly MapChunk[]): void {
    if (chunks.length === 0) {
      return
    }

    context.activeTexture(context.TEXTURE0)
    context.bindTexture(kind, texture)

    for (const chunk of chunks) {
      const { column, line } = chunk

      send(chunk)
      slots.set(slotIndex(column, line), placeName(level, column, line))
    }

    context.generateMipmap(kind)
  }

  function hasChunk(level: number, column: number, line: number): boolean {
    const known = slots.get(slotIndex(column, line))

    return known === placeName(level, column, line)
  }

  function forget(): void {
    slots.clear()
  }

  return { texture, addChunks, hasChunk, forget }
}
