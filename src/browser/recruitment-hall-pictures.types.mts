import type { PreviewSource } from './creature-view-paint.mjs'
import type { CreatureViewState } from './creature-view-state.mjs'

export interface HallPictures {
  readonly attach: (canvas: HTMLCanvasElement) => () => void
  readonly refresh: () => void
  readonly receive: (frame: CreatureViewState) => void
  readonly paint: (source: PreviewSource) => void
}
