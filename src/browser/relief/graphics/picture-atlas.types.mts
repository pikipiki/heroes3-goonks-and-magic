import type { PixelSize } from '../contracts/graphics.types.mjs'
import type { PictureArea } from '../contracts/relief.types.mjs'

export interface AtlasPlan extends PixelSize {
  readonly areas: ReadonlyMap<string, PictureArea>
}
