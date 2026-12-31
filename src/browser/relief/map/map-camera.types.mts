import type { MapTilt } from '../contracts/map.types.mjs'
import type { ScreenPoint } from '../contracts/relief.types.mjs'

export interface MapCameraView {
  readonly centre: ScreenPoint
  readonly span: number
  readonly aspect: number
  readonly pitch: number
}

export type MapPitch = (view: {
  readonly isWide: boolean
  readonly tilt: MapTilt
  readonly isHidden: boolean
  readonly elapsed: number
}) => number
