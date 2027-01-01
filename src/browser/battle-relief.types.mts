import type { PreparedAction } from './battle-action-paint.mjs'
import type { BattleAim } from './battle-aim.types.mjs'
import type { BattleShot } from './battle-shots.types.mjs'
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

export type SightHold = 'free' | 'aim' | 'held'

export interface SightView extends BattlePoint {
  readonly zoom: number
}

export interface SightMotion {
  readonly turn: () => number
  readonly rotate: (
    distance: BattlePoint,
    limits: TurnLimits | undefined,
  ) => void
  readonly pinch: (
    start: BattlePoint,
    finish: BattlePoint,
    spread: number,
  ) => void
  readonly centreOn: (place: BattlePoint, field: BattlePoint) => void
  readonly zoom: () => number
  readonly zoomTo: (zoom: number) => void
  readonly reset: () => void
  readonly next: (goal: BattleShot, hold: SightHold) => BattleSight
}

export interface BattleSightView extends SightMotion {
  readonly follow: (scene: HTMLElement, rules: SightRules) => void
  readonly observe: (placement: BattlePlacement) => void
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
  readonly action: PreparedAction | null | undefined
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
  readonly openEarly: () => void
  readonly openBeforePlay: () => boolean
  readonly isWanted: () => boolean
  readonly follow: (view: BattleReliefView) => BattleReliefFrame
}

export interface LiveReading {
  readonly read: () => BattleReading | undefined
  readonly show: (reading: BattleReading | undefined) => void
}

export interface OpeningWait {
  forget(): void
  next(): BattleReliefFrame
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
  readonly observe: (placement: BattlePlacement) => void
}
