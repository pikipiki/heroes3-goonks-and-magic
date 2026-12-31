import type { ReliefQuality } from '../../contracts/relief.types.mjs'
import type { DayLight } from '../../contracts/relief.types.mjs'
import type { TownVolumes } from './town-land.types.mjs'

export interface TownLandPasses {
  readonly fill: (volumes: TownVolumes) => void
  readonly follow: (light: DayLight) => void
  readonly draw: (painting: WebGLTexture) => void
}

export type GrowVolumes = (quality: ReliefQuality) => TownVolumes
