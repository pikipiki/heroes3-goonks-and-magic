import type { SiegeReading } from './siege.types.mjs'
import type { BattleStrike, CastSpell } from './spells.types.mjs'
import type { PixelSize, ReliefLeave } from './graphics.types.mjs'
import type {
  CameraFrame,
  Colour,
  PictureArea,
  ReliefQuality,
  ScreenPoint,
} from './relief.types.mjs'

export interface SceneryCut {
  readonly w: number
  readonly h: number
  readonly isRagged: boolean
}

export interface TroopLook {
  readonly opacity: number
  readonly outline: Colour
  readonly strength: number
  readonly isTurned: boolean
}

export interface BattleTroop {
  readonly name: string
  readonly foot: ScreenPoint
  readonly area: PictureArea
  readonly tile: ScreenPoint
  readonly cut?: SceneryCut
  readonly look?: TroopLook
}

export interface LivePicture {
  readonly picture: HTMLCanvasElement | ImageData
  readonly version: unknown
}

export interface SceneryReading {
  readonly field: string
  readonly pieces: readonly BattleTroop[]
  readonly picture: LivePicture
}

export type LandKind =
  'grass' | 'dirt' | 'sand' | 'snow' | 'swamp' | 'rough' | 'cave' | 'lava'

export interface BattleSight extends ScreenPoint {
  readonly width: number
  readonly facing: number
  readonly pitch: number
  readonly turn: number
  readonly tilt: number
}

export interface BattleScreen extends PixelSize {
  readonly windowWidth: number
  readonly windowHeight: number
}

export interface BattleReading {
  readonly troops: readonly BattleTroop[]
  readonly kept: readonly string[]
  readonly isFilmed: boolean
  readonly weekday: number
  readonly sight: BattleSight
  readonly screen: BattleScreen
  readonly landscape: LivePicture
  readonly obstacles: LivePicture
  readonly marks: LivePicture
  readonly creatures: LivePicture
  readonly effects: LivePicture | undefined
  readonly effectPixels: ImageData | undefined
  readonly spell: CastSpell | undefined
  readonly strike: BattleStrike | undefined
  readonly siege: SiegeReading | undefined
  readonly scenery: SceneryReading | undefined
  readonly land: LandKind | undefined
}

export type PlacedReading = Pick<BattleReading, 'troops' | 'kept' | 'isFilmed'>

export interface ShownTroop {
  readonly troop: BattleTroop
  readonly opacity: number
}

export interface BattleCameraView {
  readonly screen: BattleScreen
  readonly lean: ScreenPoint
  readonly sight: BattleSight
  readonly isSiege: boolean
}

export interface BattleArea {
  readonly name: string
  readonly isHidden: boolean
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

export interface BattlePlacement {
  readonly scale: number
  readonly left: number
  readonly top: number
  readonly project: (point: ScreenPoint) => ScreenPoint
  readonly unproject: (point: ScreenPoint) => ScreenPoint
  readonly areas: readonly BattleArea[]
}

export interface ReliefBattleOptions {
  readonly host: HTMLElement
  readonly quality: ReliefQuality
  readonly read: () => BattleReading | undefined
  readonly onShown: (isShown: boolean) => void
  readonly onLeave: (reason: ReliefLeave) => void
}

export interface ReliefBattle {
  readonly place: (
    reading: PlacedReading,
    size: PixelSize,
  ) => BattlePlacement | undefined
  readonly isReady: () => boolean
  readonly wake: () => void
  readonly rest: () => void
  readonly close: () => void
}
