import type { ReliefQuality } from '../contracts/relief.types.mjs'
import type { MapDrawing } from './map-passes.types.mjs'
import type { MapThings } from './map-world.types.mjs'

export interface ShownThings extends MapThings {
  readonly opacities: ReadonlyMap<number, number>
  readonly quality: ReliefQuality
}

export type PackedThings = Pick<MapDrawing, 'flat' | 'standing' | 'smoke'>
