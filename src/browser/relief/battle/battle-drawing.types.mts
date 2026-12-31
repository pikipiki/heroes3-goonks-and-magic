import type { LandView } from './land-passes.types.mjs'
import type { BattleReading, LivePicture } from '../contracts/battle.types.mjs'
import type { RenderTarget } from '../contracts/graphics.types.mjs'
import type {
  CameraFrame,
  Colour,
  DayLight,
} from '../contracts/relief.types.mjs'

export type TroopOpacities = Map<string, number>
export type CreaturePicture = LivePicture['picture']

export interface LiveTexture {
  readonly texture: WebGLTexture
  readonly send: (live: LivePicture) => void
}

export type DrawBattle = (
  target: RenderTarget,
  reading: BattleReading,
  light: DayLight,
  view: LandView,
  sprites: Float32Array,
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

export interface LandMood {
  readonly sun: Colour
  readonly haze: Colour
  readonly sky: Colour
}
