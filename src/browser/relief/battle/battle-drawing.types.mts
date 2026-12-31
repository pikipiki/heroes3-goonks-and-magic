import type { BattleReading, LivePicture } from '../contracts/battle.types.mjs'
import type { SiegeReading } from '../contracts/siege.types.mjs'
import type { RenderTarget } from '../contracts/graphics.types.mjs'
import type {
  CameraFrame,
  DayLight,
  ScreenPoint,
  Vector,
} from '../contracts/relief.types.mjs'

export type TroopOpacities = Map<string, number>
export type CreaturePicture = LivePicture['picture']

export interface LiveTexture {
  readonly texture: WebGLTexture
  readonly send: (live: LivePicture) => void
}

export interface BattleSprites {
  readonly beyond: Float32Array
  readonly near: Float32Array
  readonly fort: Float32Array
}

export interface SiegePasses {
  readonly fill: (siege: SiegeReading | undefined, pieces: Float32Array) => void
  readonly drawShadows: (cast: readonly [number, number, number]) => void
  readonly draw: () => void
}

export type DrawBattle = (
  target: RenderTarget,
  reading: BattleReading,
  light: DayLight,
  sprites: BattleSprites,
) => void

export interface BattlePainterOptions {
  readonly read: () => BattleReading | undefined
  readonly onCamera: (camera: CameraFrame) => void
}

export interface Glow {
  across: number
  down: number
  redPart: number
  green: number
  blue: number
  force: number
}

export interface FieldSide {
  readonly turn: number
  readonly pitches: { readonly lowest: number; readonly highest: number }
  readonly halfBreadth: number
  readonly depth: number
  readonly nearest: Vector
  readonly farthest: Vector
  readonly lean: ScreenPoint
}

export interface Framing {
  readonly pitch: number
  readonly width: number
  readonly lift: number
}
