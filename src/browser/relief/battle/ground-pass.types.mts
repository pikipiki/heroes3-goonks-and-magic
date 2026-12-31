import type { LiveTexture } from './battle-drawing.types.mjs'
import type { LandPasses, LandView } from './land-passes.types.mjs'

export interface GroundPictures {
  readonly landscape: LiveTexture
  readonly obstacles: LiveTexture
  readonly marks: LiveTexture
}

export interface GroundPass {
  readonly follow: LandPasses['follow']
  readonly draw: (view: LandView, pictures: GroundPictures) => void
}
