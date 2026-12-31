import { CHUNK_TILES, hasKind, TILE_KIND, WINDOW_TILES } from './map-space.mjs'
import type { TilePicture, TileWindow } from './tile-picture.types.mjs'

const CHANNELS = 4
const FULL = 255
const OUT_OF_RANGE = 128
const { seen, water, river, lava, outOfRange, exchange } = TILE_KIND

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

  for (const [index, kinds] of tiles.entries()) {
    const column = Math.floor((corner.x + (index % WINDOW_TILES)) / CHUNK_TILES)
    const down = corner.y + Math.floor(index / WINDOW_TILES)
    const line = Math.floor(down / CHUNK_TILES)
    const isShown = hasKind(kinds, seen) && hasGround(column, line)

    if (isShown) {
      const isWet = hasKind(kinds, water) || hasKind(kinds, river)
      const colours = [
        FULL,
        isWet ? FULL : 0,
        hasKind(kinds, lava) ? FULL : 0,
        markOf(kinds),
      ]

      pixels.set(colours, index * CHANNELS)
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
