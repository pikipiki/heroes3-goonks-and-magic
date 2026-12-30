import type { QualityState } from './maths.types.mjs'
import type { ReliefQuality } from './relief.types.mjs'

export interface PixelSize {
  readonly width: number
  readonly height: number
}

export interface ScreenSize extends PixelSize {
  readonly density: number
}

export interface PictureSizes {
  readonly canvas: PixelSize
  readonly scene: PixelSize
}

export type SizedQuality = Pick<QualityState, 'scale'> & {
  readonly quality: ReliefQuality
}

export interface FrameCount {
  readonly pictures: number
  readonly since: number
  readonly quietUntil: number
}

export interface FrameReading {
  readonly count: FrameCount
  readonly rate: number | undefined
}

export interface GraphicsAbilities {
  readonly webgl: boolean
  readonly largestTexture: number
  readonly sceneTextures: number
}

export type ReliefObstacle = 'webgl' | 'memory'

export type RestartChoice = 'restart' | 'restart-light' | 'give-up'
