import type { RenderTarget } from '../contracts/graphics.types.mjs'
import type {
  TownFrame,
  TownLandTextures,
  TownTextures,
} from '../contracts/town.types.mjs'

export interface TownPictures {
  readonly land: TownLandTextures
  readonly town: TownTextures
}

export type DrawTown = (
  target: RenderTarget,
  frame: TownFrame,
  pictures: TownPictures,
  sparks: Float32Array,
) => void
