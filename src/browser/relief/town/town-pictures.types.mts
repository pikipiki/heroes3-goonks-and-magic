import type { PixelPicture } from '../contracts/graphics.types.mjs'

export interface TownFiles {
  readonly portrait: string
  readonly scenery: (name: string) => string
  readonly building: (artKey: string) => string
}

export interface TownGround {
  readonly ground: PixelPicture
  readonly far: PixelPicture
  readonly cliff: PixelPicture
}
