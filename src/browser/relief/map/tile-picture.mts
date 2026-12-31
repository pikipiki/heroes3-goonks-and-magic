import { CHUNK_TILES, hasKind, TILE_KIND, WINDOW_TILES } from './map-space.mjs'
import { isSea, waterLevels } from './water-depth.mjs'
import type { TilePicture, TileWindow } from './tile-picture.types.mjs'

const CHANNELS = 4
const FULL = 255
const OUT_OF_RANGE = 128
const { seen, lava, outOfRange, exchange } = TILE_KIND

function markOf(kinds: number): number {
  if (hasKind(kinds, exchange)) {
    return FULL
  }

  return hasKind(kinds, outOfRange) ? OUT_OF_RANGE : 0
}

export function packTiles({
  tiles,
  corner,
  hasGround,
}: TileWindow): Uint8Array {
  const pixels = new Uint8Array(tiles.length * CHANNELS)
  const levels = waterLevels(tiles)

  for (const [index, kinds] of tiles.entries()) {
    const column = Math.floor((corner.x + (index % WINDOW_TILES)) / CHUNK_TILES)
    const down = corner.y + Math.floor(index / WINDOW_TILES)
    const line = Math.floor(down / CHUNK_TILES)
    const isShown = hasKind(kinds, seen) && hasGround(column, line)

    if (isShown) {
      const isMoving = isSea(kinds) || hasKind(kinds, lava)
      const colours = [FULL, 0, isMoving ? FULL : 0, markOf(kinds)]

      const start = index * CHANNELS
      const level = levels.subarray(index, index + 1)

      pixels.set(colours, start)
      pixels.set(level, start + 1)
    }
  }

  return pixels
}

export function createTilePicture(
  context: WebGL2RenderingContext,
): TilePicture {
  const { TEXTURE_2D: kind, CLAMP_TO_EDGE: edge, LINEAR } = context
  const texture = context.createTexture()

  context.bindTexture(kind, texture)
  context.texStorage2D(kind, 1, context.RGBA8, WINDOW_TILES, WINDOW_TILES)
  context.texParameteri(kind, context.TEXTURE_MIN_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_WRAP_S, edge)
  context.texParameteri(kind, context.TEXTURE_WRAP_T, edge)

  function send(view: TileWindow): void {
    context.activeTexture(context.TEXTURE0)
    context.bindTexture(kind, texture)
    context.texSubImage2D(
      kind,
      0,
      0,
      0,
      WINDOW_TILES,
      WINDOW_TILES,
      context.RGBA,
      context.UNSIGNED_BYTE,
      packTiles(view),
    )
  }

  return { texture, send }
}
