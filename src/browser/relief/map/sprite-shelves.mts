import type { PixelSize } from '../contracts/graphics.types.mjs'
import type { SpriteShelves, ShelfPlace } from './sprite-shelves.types.mjs'

export function createShelves(pageSize: number): SpriteShelves {
  let across = 0
  let down = 0
  let shelfHeight = 0
  let layer = 0

  function place({ width, height }: PixelSize): ShelfPlace {
    if (across + width > pageSize) {
      across = 0
      down += shelfHeight
      shelfHeight = 0
    }

    if (down + height > pageSize) {
      across = 0
      down = 0
      shelfHeight = 0
      layer += 1
    }

    const placed = { x: across, y: down, layer }

    across += width
    shelfHeight = Math.max(shelfHeight, height)

    return placed
  }

  return { place }
}
