import type { Browser, BrowserContext } from 'playwright-core'

export type BrowserName = 'chromium' | 'webkit'

export interface BrowserRun {
  readonly name: BrowserName
  readonly browser: Browser
}

export interface Box {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface EdgedBox extends Box {
  readonly right: number
  readonly bottom: number
}

export interface EngineBridgeOptions {
  readonly styles?: readonly string[]
  readonly modules?: readonly string[]
  readonly markup?: string
  readonly eventName?: string
  readonly overrides?: Readonly<Record<string, string>>
  readonly publishedOrigin?: string
}

export type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>

export type EngineCall = unknown[]

export type DialogSnapshot = Readonly<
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

export type BoxEdges = Pick<EdgedBox, 'x' | 'y' | 'right' | 'bottom'>
