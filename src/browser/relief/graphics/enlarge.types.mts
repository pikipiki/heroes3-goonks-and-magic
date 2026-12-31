import type { ShownPicture } from '../contracts/graphics.types.mjs'

export interface EnlargeOptions {
  readonly shape: ShownPicture
  readonly crisp: number
  readonly wrap?: GLenum
}
