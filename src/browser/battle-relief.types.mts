import type { BattleAim } from './battle-aim.types.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { BattlePlanes } from './engine/engine-pictures.mjs'
import type {
  BattlePlacement,
  BattleReading,
  BattleSight,
  LivePicture,
  ReliefBattle,
  ReliefBattleOptions,
} from './relief/contracts/battle.types.mjs'

export type BattleReliefMarks = (
  state: BattleState,
  selected: BattlePoint | null | undefined,
  duel: BattleAim | undefined,
) => LivePicture

export type BattleReliefPictures = Pick<
  BattleReading,
  | 'land'
  | 'landscape'
  | 'obstacles'
  | 'creatures'
  | 'effects'
  | 'effectPixels'
  | 'siege'
  | 'weekday'
>

export interface TurnLimits {
  readonly lowest: number
  readonly highest: number
}

export interface AimGuide {
  readonly target: string
  readonly lead: (point: BattlePoint) => void
}

export interface SightRules {
  readonly limits: TurnLimits | undefined
  readonly guide: AimGuide | undefined
}

export interface BattleSightView {
  readonly follow: (scene: HTMLElement, rules: SightRules) => void
  readonly observe: (placement: BattlePlacement) => void
  readonly approach: (
    place: BattlePoint,
    scale: number,
    turnBy?: number,
  ) => void
  readonly stepBack: () => void
  readonly showWhole: () => void
  readonly reset: () => void
  readonly next: () => BattleSight
}

export interface BattleReliefSprite {
  readonly bounds: {
    readonly stackId: number
    readonly x: number
    readonly y: number
    readonly w: number
    readonly h: number
    readonly renderX: number
    readonly renderY: number
  }
  readonly place: BattlePoint
  readonly index: number
}

export interface BattleReliefView {
  readonly scene: HTMLCanvasElement
  readonly width: number
  readonly height: number
  readonly state: BattleState & { readonly day?: unknown }
  readonly selected: BattlePoint | null | undefined
  readonly planes: BattlePlanes
  readonly atlas: CanvasImageSource
  readonly atlasVersion: unknown
  readonly sprites: readonly BattleReliefSprite[]
  readonly isActing: boolean
  readonly isWide: boolean
  readonly isClose: boolean
  readonly fighting: readonly (number | null | undefined)[]
}

export type BattleReliefFrame =
  | { readonly view: 'flat' | 'loading' }
  | { readonly view: 'relief'; readonly placement: BattlePlacement }

export interface BattleReliefModule {
  readonly openReliefBattle: (
    options: ReliefBattleOptions,
  ) => ReliefBattle | undefined
}

export type BattleReliefRequest = Pick<ReliefBattleOptions, 'quality' | 'read'>

export interface BattleRelief {
  readonly warm: () => void
  readonly isWanted: () => boolean
  readonly follow: (view: BattleReliefView) => BattleReliefFrame
}

export interface OpeningWait {
  forget(): void
  next(): BattleReliefFrame
}

export interface CloserView {
  readonly forget: () => void
  readonly follow: (
    view: BattleReliefView,
    placement: BattlePlacement,
    duel: BattleAim | undefined,
  ) => void
}

export interface ShownAim {
  readonly marks: LivePicture
  readonly sight: BattleSight
  readonly duel: BattleAim | undefined
  readonly isFacingRight: boolean | undefined
}

export interface BattleWatch {
  readonly rest: () => void
  readonly forget: () => void
  readonly follow: (
    view: BattleReliefView,
    siege: BattleReading['siege'],
  ) => ShownAim
  readonly approach: (
    view: BattleReliefView,
    placement: BattlePlacement,
  ) => void
}

export interface SightMotion {
  readonly read: () => BattleSight
  readonly change: (sight: BattleSight) => void
  readonly approach: BattleSightView['approach']
  readonly stepBack: () => void
  readonly showWhole: () => void
  readonly reset: () => void
  readonly next: () => BattleSight
}
