import type { MapSprite } from './map-world.types.mjs'
import type { SpriteShape } from './sprite-shape.types.mjs'

const PIXEL_BYTES = 4
const ALPHA = 3
const SOLID = 200
const COMPARED_LINES = 14
const MIXER = 131
const CODES = 1_000_003

function solidColumns(
  { width, pixels }: MapSprite,
  line: number,
): readonly number[] {
  const start = line * width * PIXEL_BYTES
  const columns: number[] = []

  for (let column = 0; column < width; column += 1) {
    const alpha = pixels[start + column * PIXEL_BYTES + ALPHA] ?? 0

    if (alpha > SOLID) {
      columns.push(column)
    }
  }

  return columns
}

export function shapeOf(sprite: MapSprite): SpriteShape | undefined {
  let line = sprite.height - 1

  while (line >= 0 && solidColumns(sprite, line).length === 0) {
    line -= 1
  }

  const bottom = line + 1

  if (bottom < COMPARED_LINES) {
    return undefined
  }

  let code = 0
  let left = sprite.width

  for (; line >= bottom - COMPARED_LINES; line -= 1) {
    const columns = solidColumns(sprite, line)

    code = (code * MIXER + columns.length) % CODES
    left = Math.min(left, ...columns)
  }

  return { code, left, bottom }
}
