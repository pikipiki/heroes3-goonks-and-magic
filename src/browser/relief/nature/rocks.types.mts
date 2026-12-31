import type { Vector } from '../contracts/relief.types.mjs'

export interface RockSize {
  readonly radius: number
  readonly height: number
}

export interface RockCut {
  readonly heading: Vector
  readonly reach: number
}
