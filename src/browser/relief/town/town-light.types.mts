import type { Vector } from '../contracts/relief.types.mjs'

export interface SunStep {
  readonly hour: number
  readonly direction: Vector
}
