import type { TownFrame } from '../contracts/town.types.mjs'

export interface TownBatches {
  readonly fill: (frame: TownFrame) => void
  readonly drawItems: (first: number, count: number) => void
  readonly drawSparks: (sparks: Float32Array) => void
}
