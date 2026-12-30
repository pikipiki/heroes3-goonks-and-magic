import type { PixelPicture, PixelSize, ReliefLeave } from './graphics.types.mjs'
import type {
  CameraFrame,
  DayLight,
  Lamp,
  PictureArea,
  ReliefQuality,
  SceneItem,
  ScreenPoint,
} from './relief.types.mjs'

export type TownKind = 'building' | 'landscape' | 'gate' | 'guild'

export interface TownWindows {
  readonly glass?: string
  readonly opening?: string
  readonly gate?: string
  readonly lamp?: string
}

export interface TownSite {
  readonly middle: number
  readonly foot: number
  readonly distanceFoot?: number
  readonly scale: number
  readonly kind?: TownKind
}

export interface TownMist {
  readonly distance: number
  readonly height: number
  readonly strength: number
}

export interface TownScenery {
  readonly sites: Readonly<Record<string, TownSite>>
  readonly windows: Readonly<Record<string, TownWindows>>
  readonly lamps: Readonly<Record<string, TownLamp>>
  readonly smoke: Readonly<Record<string, ScreenPoint>>
}

export interface TownLamp extends ScreenPoint {
  readonly reach: number
}

export interface ShownBuilding {
  readonly id: number
  readonly site: string
  readonly artKey: string
}

export interface TownItem extends SceneItem {
  readonly id: number | undefined
  readonly site: string
  readonly kind: TownKind
}

export interface TownScene {
  readonly camera: CameraFrame
  readonly light: DayLight
  readonly lamps: readonly Lamp[]
  readonly items: readonly TownItem[]
}

export interface TownView {
  readonly aspect: number
  readonly lean: ScreenPoint
}

export interface NamedPicture {
  readonly name: string
  readonly picture: PixelPicture
}

export interface TownAtlas {
  readonly colours: PixelPicture
  readonly relief: PixelPicture
  readonly areas: ReadonlyMap<string, PictureArea>
}

export interface TownReading {
  readonly buildings: readonly ShownBuilding[]
  readonly weekday: number
  readonly hovered: number | undefined
}

export interface TownTextures {
  readonly areas: ReadonlyMap<string, PictureArea>
  readonly atlasSize: PixelSize
  readonly colours: WebGLTexture
  readonly relief: WebGLTexture
  readonly windows: WebGLTexture
}

export interface TownLandTextures {
  readonly ground: WebGLTexture
  readonly far: WebGLTexture
  readonly noise: WebGLTexture
}

export interface TownFrame {
  readonly scene: TownScene
  readonly states: readonly TownItemState[]
}

export interface TownItemState {
  readonly built: number
  readonly glow: number
}

export interface TownPlacedTarget {
  readonly hit: TargetBox
  readonly labelLines: readonly string[]
  readonly labelHeight: number
  readonly labelWidth: number
  readonly labelLeft: number
  readonly labelTop: number
}

export interface TargetBox {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface NamedBuilding extends ShownBuilding {
  readonly label: string
}

export interface PlacedTargets extends PixelSize {
  readonly measure: (label: string) => number
}

export interface CastleTownOptions {
  readonly host: HTMLElement
  readonly quality: ReliefQuality
  readonly read: () => TownReading
  readonly onShown: (isShown: boolean) => void
  readonly onLeave: (reason: ReliefLeave) => void
}

export interface CastleTown {
  readonly place: <Building extends NamedBuilding>(
    buildings: readonly Building[],
    size: PlacedTargets,
  ) => readonly (Building & TownPlacedTarget)[]
  readonly close: () => void
}
