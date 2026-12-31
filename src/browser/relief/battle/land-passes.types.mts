import type { LandKind } from '../contracts/battle.types.mjs'
import type { SiegeReading } from '../contracts/siege.types.mjs'
import type { ReliefProgram } from '../contracts/graphics.types.mjs'
import type {
  CameraFrame,
  DayLight,
  Vector,
} from '../contracts/relief.types.mjs'

export interface KeptPlace {
  readonly place: Vector
  readonly radius: number
}

export interface LandView {
  readonly kind: LandKind | undefined
  readonly siege: SiegeReading | undefined
  readonly isHigh: boolean
  readonly camera: CameraFrame
  readonly target: Vector
  readonly kept: readonly KeptPlace[]
}

export interface LandPasses {
  readonly follow: (view: LandView, light: DayLight) => void
  readonly readSun: (program: ReliefProgram) => void
  readonly draw: (view: LandView) => void
}
