import type { Mock } from 'vitest'
import type { AssetLocation } from '../../src/browser/resources.mts'

type NativeOperation = Mock<(...argumentsList: unknown[]) => unknown>

export interface FixtureRuntime {
  FS?: {
    readdir?: (path: string) => readonly string[]
    unlink?: (path: string) => void
  }
  goonkTemporaryStorage?: boolean
  _vcmiOnlineRoomAction?: Mock<
    (action: number, pointer: number, length: number) => void
  >
  readonly _vcmiMobileEnable: NativeOperation
  readonly _vcmiMobileCommand: NativeOperation
  readonly _vcmiMobilePointer: NativeOperation
  readonly _vcmiMobilePan: NativeOperation
}

export interface BrowserEnvironment {
  readonly runtime: FixtureRuntime
  readonly canvas: HTMLCanvasElement
  readonly resizeObservers: readonly ResizeNotice[]
  runFrame(timestamp?: number): void
  restore(): void
}

interface ViewRectangle {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

interface FixtureHero {
  readonly index: number
  readonly name: string
  readonly movement: number
  readonly maxMovement: number
  readonly selected: boolean
}

interface FixtureTown {
  readonly id: number
  readonly index: number
  readonly name: string
}

interface FixtureOwner {
  readonly id: number
  readonly name: string
}

interface FixtureArmy extends FixtureOwner {
  readonly slots: readonly [
    {
      readonly id: number
      readonly name: string
      readonly count: number
      readonly icon: string
    },
  ]
}

export interface SampleMapState {
  readonly mode: 'map'
  readonly turn: boolean
  readonly heroId: number
  readonly heroName: string
  readonly hasPath: boolean
  readonly pathTurns: number
  readonly turnRemainingMs: number
  readonly resources: readonly number[]
  readonly heroes: readonly [FixtureHero, FixtureHero]
  readonly towns: readonly [FixtureTown, FixtureTown]
  readonly exchangePartners: readonly [FixtureOwner, FixtureOwner]
  readonly mapOverview: {
    readonly view: ViewRectangle
    readonly rect: ViewRectangle
    readonly viewport: ViewRectangle
    readonly width: number
    readonly height: number
    readonly level: number
  }
  readonly armies: readonly [FixtureArmy]
}

export type FixtureRectangle = Omit<DOMRect, 'toJSON'>

export interface FixtureMeasuredElement extends Omit<
  Element,
  'getBoundingClientRect'
> {
  getBoundingClientRect(): FixtureRectangle
}

export type ResizeNotice = (entries?: readonly ResizeObserverEntry[]) => void

export interface FixtureObserver {
  readonly callback: ResizeNotice
  readonly targets: Set<FixtureMeasuredElement>
}

export interface BrowserFixtureWindow extends Pick<Window, 'dispatchEvent'> {
  Module?: FixtureRuntime
  goonkMobileActive?: boolean
  goonkOnlineConfigured?: boolean
  goonkHostedAlerts?: boolean
  goonkAssetURLs?: AssetLocation[]
  goonkAssetsReady?: Promise<void>
  goonkMobileState?: unknown
  goonkBattlePlanes?: unknown
  goonkBattleSpriteBounds?: unknown
}

export interface SceneDrawing {
  readonly drawImage: CanvasRenderingContext2D['drawImage'] &
    Partial<Pick<NativeOperation, 'mockClear' | 'mock'>>
  readonly fillRect: CanvasRenderingContext2D['fillRect']
}

export type CanvasContext = SceneDrawing & {
  readonly canvas: HTMLCanvasElement
} & Readonly<Record<string, unknown>>

export interface FixtureImageElement {
  readonly prototype: Partial<Pick<HTMLImageElement, 'decode'>>
}

export interface FixtureCanvasElement {
  readonly prototype: {
    getContext(this: HTMLCanvasElement): unknown
    getBoundingClientRect(this: HTMLCanvasElement): FixtureRectangle
  }
}

export interface FixtureStyles {
  readonly prototype: {
    [Symbol.iterator]?: (this: CSSStyleDeclaration) => IterableIterator<string>
  }
}

export type ClientAxis = 'clientWidth' | 'clientHeight'

export interface EnvironmentOptions {
  readonly language?: 'en' | 'fr'
}
