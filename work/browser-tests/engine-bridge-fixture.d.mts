import type { Browser, BrowserContext, Locator, Page } from 'playwright-core'

type BrowserName = 'chromium' | 'webkit'

interface BrowserRun {
  readonly name: BrowserName
  readonly browser: Browser
}

interface Box {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

interface EdgedBox extends Box {
  readonly right: number
  readonly bottom: number
}

interface EngineBridgeOptions {
  readonly styles?: readonly string[]
  readonly modules?: readonly string[]
  readonly markup?: string
  readonly eventName?: string
  readonly overrides?: Readonly<Record<string, string>>
  readonly publishedOrigin?: string
}

type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>
type EngineCall = unknown[]
type DialogSnapshot = Readonly<
  Record<string, boolean | readonly boolean[] | number>
>

export interface SurfaceSnapshot {
  readonly controls: readonly BoxEdges[]
  readonly header: BoxEdges
  readonly content: BoxEdges
  readonly wide: number
  readonly tall: number
  readonly phase?: string | undefined
}

export interface MediaSnapshot {
  readonly source: string | null
  readonly paused: boolean
  readonly muted: boolean
  readonly position: number
  readonly duration: number
}

export interface EngineBridge {
  readonly errors: readonly string[]
  settle(): Promise<void>
  emit(name: string, detail?: unknown): Promise<void>
  recorded(kind: 'structure'): [snapshot: DialogSnapshot][]
  recorded(kind: 'surface'): [snapshot: SurfaceSnapshot][]
  recorded(kind: 'media'): [snapshot: MediaSnapshot | null][]
  recorded(kind: string, code?: unknown): EngineCall[]
  replace(next: object): Promise<void>
  patch(change: object): Promise<void>
  commands(code?: number): [action: number, ...values: unknown[]][]
  pointers(): EngineCall[]
  clear(): Promise<void>
  lastCommand(expected: readonly unknown[]): Promise<void>
}

export function forEachBrowser(
  run: (browser: BrowserRun) => Promise<void> | void,
): Promise<void>

export function serveSources(
  page: Page,
  overrides?: Readonly<Record<string, string>>,
): Promise<void>

export function eventually<Result, Accepted extends Result>(
  read: () => Result | PromiseLike<Result>,
  accept: (value: Result) => value is Accepted,
  message: string,
  limit?: number,
): Promise<Accepted>

export function eventually<Result>(
  read: () => Result | PromiseLike<Result>,
  accept: (value: Result) => unknown,
  message: string,
  limit?: number,
): Promise<Result>

export function savedLanguage(value: string, origin?: string): StorageState

export function expectClass(
  locator: Locator,
  expected: string,
  message: string,
): Promise<void>

export function colourSpread(locator: Locator): Promise<number>

export function assertInside(box: Box, frame: Box, message: string): void

export function visibleBox(locator: Locator, message: string): Promise<EdgedBox>

type BoxEdges = Pick<EdgedBox, 'x' | 'y' | 'right' | 'bottom'>

export function boxesOverlap(first: BoxEdges, second: BoxEdges): boolean

export function elementReference(locator: Locator): Promise<string>

export function containerBox(
  locator: Locator,
  content: RegExp,
  levels?: number,
): Promise<Box>

export function focusedElement(scope: Locator | Page): Promise<string>

export function openEngineBridge(
  page: Page,
  options?: EngineBridgeOptions,
): Promise<EngineBridge>
