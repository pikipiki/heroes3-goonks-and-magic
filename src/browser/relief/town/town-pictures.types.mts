import type { ShownPicture } from '../contracts/graphics.types.mjs'

export interface TownFiles {
  readonly portrait: string
  readonly backdrop: string | undefined
  readonly far: string | undefined
  readonly farShape: string
  readonly land: string
  readonly buildings: string
  readonly relief: string
  readonly windows: string
  readonly shape: string
}

export interface ShapedPicture {
  readonly picture: ShownPicture
  readonly shape: ShownPicture
}

export interface TownPictures {
  readonly ground: ShapedPicture
  readonly far: ShapedPicture
  readonly buildings: ShapedPicture
  readonly relief: ShownPicture
  readonly windows: ShownPicture
}
