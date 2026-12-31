import { isLyingSprite } from './lying-sprites.mjs'
import { createShelves } from './sprite-shelves.mjs'
import { ventOf } from './volcanoes.mjs'
import type {
  MapSprite,
  PlacedSprite,
  SpriteAtlas,
} from './map-world.types.mjs'
import type { SpriteShelves } from './sprite-shelves.types.mjs'

export const ATLAS_SIZE = 2048

const BORDER = 1
const PIXEL_BYTES = 4
const ALPHA = 3
const FULL = 255
const FIRST_SPRITE = 0

function createPages(
  context: WebGL2RenderingContext,
  layers: number,
): WebGLTexture {
  const { TEXTURE_2D_ARRAY: kind, CLAMP_TO_EDGE: edge, LINEAR } = context
  const texture = context.createTexture()

  context.activeTexture(context.TEXTURE0)
  context.bindTexture(kind, texture)
  context.texStorage3D(kind, 1, context.RGBA8, ATLAS_SIZE, ATLAS_SIZE, layers)
  context.texParameteri(kind, context.TEXTURE_MIN_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_WRAP_S, edge)
  context.texParameteri(kind, context.TEXTURE_WRAP_T, edge)

  return texture
}

export function multiplyByAlpha(pixels: Uint8Array): Uint8Array {
  const multiplied = new Uint8Array(pixels)
  const bytes = new DataView(multiplied.buffer)

  for (let start = 0; start < multiplied.length; start += PIXEL_BYTES) {
    const alpha = bytes.getUint8(start + ALPHA)

    if (alpha < FULL) {
      for (let index = start; index < start + ALPHA; index += 1) {
        multiplied[index] = (bytes.getUint8(index) * alpha) / FULL
      }
    }
  }

  return multiplied
}

function sendSprite(
  context: WebGL2RenderingContext,
  { area, layer, width, height, pixels }: PlacedSprite,
): void {
  if (pixels.length === 0) {
    return
  }

  context.texSubImage3D(
    context.TEXTURE_2D_ARRAY,
    0,
    area.x + BORDER,
    area.y + BORDER,
    layer,
    width,
    height,
    1,
    context.RGBA,
    context.UNSIGNED_BYTE,
    pixels,
  )
}

function placeSprite(shelves: SpriteShelves, sprite: MapSprite): PlacedSprite {
  const width = sprite.width + BORDER * 2
  const height = sprite.height + BORDER * 2
  const { x: across, y: down, layer } = shelves.place({ width, height })
  const area = { x: across, y: down, w: width, h: height }
  const pixels = multiplyByAlpha(sprite.pixels)

  const isLying = isLyingSprite(sprite)
  const vent = ventOf(sprite)

  return { ...sprite, pixels, area, layer, isLying, vent }
}

export function createSpriteAtlas(
  context: WebGL2RenderingContext,
): SpriteAtlas {
  const { TEXTURE_2D_ARRAY: kind } = context
  const placed = new Map<number, PlacedSprite>()
  let shelves = createShelves(ATLAS_SIZE)
  let layers = 1
  let pages = createPages(context, layers)

  function sendAll(sprites: Iterable<PlacedSprite>): void {
    context.activeTexture(context.TEXTURE0)
    context.bindTexture(kind, pages)

    for (const sprite of sprites) {
      sendSprite(context, sprite)
    }
  }

  function addSprites(sprites: readonly MapSprite[]): void {
    const isNewList = sprites.some(({ name }) => name === FIRST_SPRITE)

    if (isNewList && placed.size > 0) {
      forget()
    }

    const added = sprites.map((sprite) => placeSprite(shelves, sprite))
    const highest = Math.max(0, ...added.map(({ layer }) => layer))
    const isFull = highest >= layers

    for (const sprite of added) {
      placed.set(sprite.name, sprite)
    }

    if (isFull) {
      layers = Math.max(highest + 1, layers * 2)
      context.deleteTexture(pages)
      pages = createPages(context, layers)
    }

    if (added.length > 0) {
      sendAll(isFull ? placed.values() : added)
    }
  }

  function spriteOf(name: number): PlacedSprite | undefined {
    return placed.get(name)
  }

  function forget(): void {
    placed.clear()
    shelves = createShelves(ATLAS_SIZE)
    layers = 1
    context.deleteTexture(pages)
    pages = createPages(context, layers)
  }

  function bind(unit: number): void {
    context.activeTexture(context.TEXTURE0 + unit)
    context.bindTexture(kind, pages)
  }

  return { addSprites, spriteOf, forget, bind }
}
