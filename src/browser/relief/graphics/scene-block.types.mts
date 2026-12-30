import type { DayLight, Lamp, CameraFrame } from '../contracts/relief.types.mjs'

export interface SceneNumbers {
  readonly camera: CameraFrame
  readonly light: DayLight
  readonly lamps: readonly Lamp[]
  readonly time: number
  readonly isHigh: boolean
}
