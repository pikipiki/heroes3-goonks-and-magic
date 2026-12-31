import type { QualityState } from './maths.types.mjs'
import type {
  Colour,
  ReliefQuality,
  SceneMoment,
  ScreenPoint,
  Vector,
} from './relief.types.mjs'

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
  readonly largestTexture: number
  readonly sceneTextures: number
}

export type RestartChoice = 'restart' | 'restart-light' | 'give-up'

export interface ShaderSource {
  readonly vertex: string
  readonly fragment: string
}

export interface ReliefProgram {
  readonly program: WebGLProgram
  readonly locate: (name: string) => WebGLUniformLocation | null
}

export interface PixelPicture extends PixelSize {
  readonly pixels: Uint8Array
}

export type ShownPicture = ImageBitmap | HTMLCanvasElement

export interface PictureOptions {
  readonly wrap?: GLenum
  readonly mipmaps?: boolean
}

export interface TargetOptions {
  readonly format?: GLenum
  readonly mipmaps?: boolean
  readonly hasDepth?: boolean
}

export interface RenderTarget extends PixelSize {
  readonly texture: WebGLTexture
  readonly frame: WebGLFramebuffer
  readonly depth?: WebGLRenderbuffer | undefined
}

export interface ReliefGraphics {
  readonly context: WebGL2RenderingContext
  readonly drawSquare: () => void
  readonly brightFormat: GLenum
  readonly wideColours: boolean
}

export interface FinishTargets {
  readonly scene: RenderTarget
  readonly soft: RenderTarget
  readonly spare: RenderTarget
  readonly nearHalo: RenderTarget
  readonly nearSpare: RenderTarget
  readonly farHalo: RenderTarget
  readonly farSpare: RenderTarget
  readonly rays: RenderTarget | undefined
}

export interface FinishLook {
  readonly night: number
  readonly sunColour: Colour
  readonly sharpHeight: number
  readonly sharpSpan: number
  readonly raysFrom: ScreenPoint
}

export type DrawFinish = (targets: FinishTargets, look: FinishLook) => void

export type ReliefLeave = 'webgl' | 'memory' | 'slow' | 'lost' | 'failed'

export interface ReliefPainter {
  readonly resize: (size: PixelSize, quality: ReliefQuality) => void
  readonly paint: (moment: SceneMoment) => void
}

export interface ReliefFrames {
  readonly request: (draw: (now: number) => void) => number
  readonly cancel: (request: number) => void
  readonly now: () => number
}

export interface ReliefLoopOptions {
  readonly frames: ReliefFrames
  readonly quality: ReliefQuality
  readonly readGravity: () => Vector | undefined
  readonly resize: (quality: SizedQuality) => void
  readonly paint: (moment: SceneMoment) => void
  readonly leave: () => void
}

export interface ReliefLoop {
  readonly settle: () => void
  readonly push: (push: ScreenPoint) => void
  readonly stop: () => void
}

export interface ReliefScreenOptions {
  readonly host: HTMLElement
  readonly quality: ReliefQuality
  readonly prepare: (graphics: ReliefGraphics) => Promise<ReliefPainter>
  readonly onShown: (isShown: boolean) => void
  readonly onLeave: (reason: ReliefLeave) => void
}

export interface ReliefSession {
  readonly canvas: HTMLCanvasElement
  readonly push: (push: ScreenPoint) => void
  readonly isReady: () => boolean
  readonly wake: () => void
  readonly rest: () => void
  readonly close: () => void
}

export interface ReliefDisplayOptions {
  readonly canvas: HTMLCanvasElement
  readonly host: HTMLElement
  readonly readGravity: () => Vector | undefined
  readonly onShown: (isShown: boolean) => void
  readonly onSlow: () => void
}

export interface ReliefDisplay {
  readonly show: (painter: ReliefPainter, quality: ReliefQuality) => void
  readonly hide: () => void
  readonly refresh: () => void
  readonly settle: () => void
  readonly push: (push: ScreenPoint) => void
}

export interface DeviceWatch {
  readonly canvas: HTMLCanvasElement
  readonly host: HTMLElement
  readonly signal: AbortSignal
  readonly onLost: () => void
  readonly onRestored: () => void
  readonly onSize: () => void
  readonly onVisible: () => void
}
