import type { RenderTarget } from '../contracts/graphics.types.mjs'
import type { TownFrame, TownTextures } from '../contracts/town.types.mjs'
import type { TownLandPasses } from './land/town-land-passes.types.mjs'

export interface TownPassPlaces {
  readonly land: Pick<TownLandPasses, 'draw'>
  readonly noise: WebGLTexture
}

export type DrawTown = (
  target: RenderTarget,
  frame: TownFrame,
  town: TownTextures,
  sparks: Float32Array,
) => void
