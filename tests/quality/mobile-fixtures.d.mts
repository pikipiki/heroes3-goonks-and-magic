import type { Mock } from 'vitest'

type NativeOperation = Mock<(...argumentsList: unknown[]) => unknown>

interface FixtureRuntime {
  FS?: {
    readdir?: (path: string) => readonly string[]
    unlink?: (path: string) => void
  }
  goonkTemporaryStorage?: boolean
  readonly _vcmiMobileEnable: NativeOperation
  readonly _vcmiMobileCommand: NativeOperation
  readonly _vcmiMobilePointer: NativeOperation
  readonly _vcmiMobilePan: NativeOperation
}

interface BrowserEnvironment {
  readonly runtime: FixtureRuntime
  readonly canvas: HTMLCanvasElement
  readonly resizeObservers: readonly ((
    entries?: readonly ResizeObserverEntry[],
  ) => void)[]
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

export declare const sampleMapState: {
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

export function setElementSize(
  element: Element,
  width: number,
  height: number,
  top?: number,
  left?: number,
): void

export function announceInstallNotice(text: string): void

export function setOverviewSize(
  width: number,
  height: number,
  top?: number,
  left?: number,
): void

export function installMobileEnv(options?: {
  readonly language?: string
}): BrowserEnvironment

export function sendState(
  detail: object,
  environment?: Pick<BrowserEnvironment, 'runFrame'>,
): void
