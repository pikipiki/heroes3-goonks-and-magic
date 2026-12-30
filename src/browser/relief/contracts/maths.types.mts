import type {
  CameraFrame,
  ReliefQuality,
  SceneDescription,
  SceneItem,
  ScreenPoint,
  Vector,
} from './relief.types.mjs'

export interface CameraView {
  readonly target: Vector
  readonly width: number
  readonly yaw: number
  readonly pitch: number
  readonly halfAngle: number
  readonly aspect: number
  readonly headroom: number
  readonly offset: ScreenPoint
  readonly centre: ScreenPoint
}

export interface ProjectedPoint extends ScreenPoint {
  readonly distance: number
}

export interface TiltState {
  readonly gravity: Vector | undefined
  readonly rest: Vector | undefined
  readonly push: ScreenPoint
  readonly lean: ScreenPoint
}

export interface QualityState {
  readonly quality: ReliefQuality | 'stop'
  readonly scale: number
  readonly slowReadings: number
  readonly firstSlowRate: number | undefined
  readonly settled: boolean
}

export interface ScreenBox {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
  readonly distance: number
}

export type ItemBox = (
  sceneItem: SceneItem,
  camera: CameraFrame,
) => ScreenBox | undefined

export type SolidTest = (sceneItem: SceneItem, point: ScreenPoint) => boolean

export type Opacities = ReadonlyMap<string, number>

export type FadeScene = Pick<
  SceneDescription,
  'camera' | 'items' | 'alwaysVisible'
>

export type AimCamera = (view: CameraView) => CameraFrame

export type ProjectPoint = (
  point: Vector,
  camera: CameraFrame,
) => ProjectedPoint

export type GroundAt = (
  point: ScreenPoint,
  camera: CameraFrame,
) => Vector | undefined
