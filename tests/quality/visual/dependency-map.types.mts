import type { ScreenSuites, ToolingIndex } from './tooling-graph.mts'

type CaptureEngine = 'chromium' | 'webkit'

export interface ParsedImageName {
  readonly engine: CaptureEngine
  readonly screen: string
  readonly language: 'fr' | 'en'
  readonly width: number
}

export interface CaptureDependencies {
  readonly suite: string
  readonly image: string
  readonly files: Iterable<string>
  readonly tokens: Iterable<string>
}

export interface MapMetadata {
  readonly revision?: string
  readonly sha?: string
  readonly fingerprint?: string
  readonly createdAt?: string
}

export interface ScreenDependencies {
  readonly files: ReadonlySet<string>
  readonly tokens: ReadonlySet<string>
  readonly variants: number
}

export interface StoredDependencyMap extends MapMetadata {
  readonly version: number
  readonly inventory: ScreenSuites
  readonly dictionary: {
    readonly files: readonly string[]
    readonly tokens: readonly string[]
  }
  readonly screens: Readonly<
    Record<
      string,
      {
        readonly files: readonly number[]
        readonly tokens: readonly number[]
        readonly variants: number
      }
    >
  >
}

export interface OpenDependencyMap extends Omit<
  StoredDependencyMap,
  'screens'
> {
  readonly screens: Map<string, ScreenDependencies>
}

export interface VisualChange {
  readonly path: string
  readonly before?: string | null
  readonly after?: string | null
}

export interface VisualImpact {
  readonly full: boolean
  readonly fullReasons: readonly string[]
  readonly screens: ReadonlyMap<string, readonly string[]>
  readonly ignored: readonly string[]
  readonly neutral: readonly string[]
}

export interface ImpactOptions {
  readonly map: Pick<OpenDependencyMap, 'screens'>
  readonly changes: Iterable<VisualChange>
  readonly inventory: ScreenSuites
  readonly tooling: ToolingIndex
}

export interface PendingScreen {
  files: Set<number>
  tokens: Set<number>
  variants: number
}

export interface MutableImpact {
  full: boolean
  fullReasons: string[]
  screens: Map<string, string[]>
  ignored: string[]
  neutral: string[]
}
