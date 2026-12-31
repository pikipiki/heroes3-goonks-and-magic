import type { DayLight, Vector } from '../contracts/relief.types.mjs'

export interface LandDrawing {
  readonly draw: () => void
  readonly remove: () => void
}

export interface SunView {
  readonly centre: Vector
  readonly breadth: number
  readonly depth: number
}

export type SunRow = readonly [number, number, number, number]

export interface SunPicture {
  readonly texture: WebGLTexture
  readonly turnTo: (light: DayLight) => void
  readonly draw: (drawing: Pick<LandDrawing, 'draw'>) => void
  readonly rows: () => readonly SunRow[]
}
