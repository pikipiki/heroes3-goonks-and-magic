import type { PixelSize, ReliefLeave } from './graphics.types.mjs'
import type { ReliefQuality, ScreenPoint } from './relief.types.mjs'

export type MapMist = 'clouds' | 'black' | 'starfield'
export type MapTilt = 'low' | 'middle' | 'high'
export type MapWeather = 'off' | 'light' | 'strong'
export type MapWaves = 'calm' | 'gentle' | 'strong'

export interface MapReading {
  readonly packets: readonly ArrayBuffer[]
  readonly span: number
  readonly isWide: boolean
  readonly weekday: number
  readonly mist: MapMist
  readonly tilt: MapTilt
  readonly waves: MapWaves
  readonly weather: MapWeather
}

export interface ReliefMapOptions {
  readonly host: HTMLElement
  readonly quality: ReliefQuality
  readonly start: () => void
  readonly read: () => MapReading | undefined
  readonly onShown: (isShown: boolean) => void
  readonly onLeave: (reason: ReliefLeave) => void
}

export type MapView = 'loading' | 'relief' | 'flat'

export interface ReliefMap {
  readonly view: () => MapView
  readonly centre: () => ScreenPoint | undefined
  readonly pick: (
    point: ScreenPoint,
    size: PixelSize,
  ) => ScreenPoint | undefined
  readonly ground: (
    point: ScreenPoint,
    size: PixelSize,
  ) => ScreenPoint | undefined
  readonly isReady: () => boolean
  readonly wake: () => void
  readonly rest: () => void
  readonly close: () => void
}
