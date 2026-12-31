import type { MapDrawing } from './map-passes.types.mjs'

export interface SmokePass {
  readonly fill: (drawing: MapDrawing) => void
  readonly drawShadow: (drawing: MapDrawing) => void
  readonly draw: (drawing: MapDrawing) => void
}
