import type { RenderTarget } from '../contracts/graphics.types.mjs'
import type {
  TownFrame,
  TownPaintings,
  TownTextures,
} from '../contracts/town.types.mjs'
import type { TownLandPasses } from './land/town-land-passes.types.mjs'

export interface TownPassPlaces {
  readonly land: Pick<TownLandPasses, 'draw'>
  readonly noise: WebGLTexture
}

export interface ShownPictures {
  readonly paintings: TownPaintings
  readonly town: TownTextures
}

export type DrawTown = (
  target: RenderTarget,
  frame: TownFrame,
  pictures: ShownPictures,
  sparks: Float32Array,
) => void
