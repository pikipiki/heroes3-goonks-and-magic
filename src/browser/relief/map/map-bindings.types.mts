import type { ReliefProgram } from '../contracts/graphics.types.mjs'
import type { MapDrawing } from './map-passes.types.mjs'

export interface MapBindings {
  readonly start: (program: ReliefProgram, drawing: MapDrawing) => void
  readonly useSprites: (program: ReliefProgram) => void
  readonly useGround: (program: ReliefProgram) => void
  readonly useHero: (program: ReliefProgram, drawing: MapDrawing) => void
  readonly useShade: (program: ReliefProgram, drawing: MapDrawing) => void
}
