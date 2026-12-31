import type { RenderTarget } from '../contracts/graphics.types.mjs'
import type { MapMist, MapWaves, MapWeather } from '../contracts/map.types.mjs'
import type { HeroSpot } from './hero-spot.types.mjs'
import type {
  DayLight,
  ReliefQuality,
  ScreenPoint,
} from '../contracts/relief.types.mjs'

export interface MapDrawing {
  readonly scene: RenderTarget
  readonly shade: RenderTarget
  readonly light: DayLight
  readonly corner: ScreenPoint
  readonly mist: MapMist
  readonly waves: MapWaves
  readonly weather: MapWeather
  readonly level: number
  readonly quality: ReliefQuality
  readonly flat: Float32Array
  readonly standing: Float32Array
  readonly smoke: Float32Array
  readonly hero: HeroSpot
}

export interface MapPictures {
  readonly ground: WebGLTexture
  readonly tiles: WebGLTexture
  readonly bindSprites: (unit: number) => void
}

export type DrawMap = (drawing: MapDrawing) => void
