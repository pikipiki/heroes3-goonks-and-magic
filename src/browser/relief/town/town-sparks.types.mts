import type { Colour, Vector } from '../contracts/relief.types.mjs'

export interface Spark {
  readonly place: Vector
  readonly size: number
  readonly colour: Colour
  readonly solid: number
}
