import type { ShownPicture } from '../contracts/graphics.types.mjs'

export interface TownFiles {
  readonly buildings: string
  readonly relief: string
  readonly windows: string
  readonly shape: string
}

export type TownPictures = Readonly<Record<keyof TownFiles, ShownPicture>>
