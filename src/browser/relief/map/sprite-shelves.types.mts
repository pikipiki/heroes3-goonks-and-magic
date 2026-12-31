import type { PixelSize } from '../contracts/graphics.types.mjs'
import type { ScreenPoint } from '../contracts/relief.types.mjs'

export interface ShelfPlace extends ScreenPoint {
  readonly layer: number
}

export interface SpriteShelves {
  readonly place: (size: PixelSize) => ShelfPlace
}
