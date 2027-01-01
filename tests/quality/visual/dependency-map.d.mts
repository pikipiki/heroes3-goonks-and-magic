import type { ScreenSuites, ToolingIndex } from './tooling-graph.mts'

type CaptureEngine = 'chromium' | 'webkit'

interface ParsedImageName {
  readonly engine: CaptureEngine
  readonly screen: string
  readonly language: 'fr' | 'en'
  readonly width: number
}

interface CaptureDependencies {
  readonly suite: string
  readonly image: string
  readonly files: Iterable<string>
  readonly tokens: Iterable<string>
}

interface MapMetadata {
  readonly revision?: string
  readonly sha?: string
  readonly fingerprint?: string
  readonly createdAt?: string
}

interface ScreenDependencies {
  readonly files: ReadonlySet<string>
  readonly tokens: ReadonlySet<string>
  readonly variants: number
}

interface StoredDependencyMap extends MapMetadata {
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

interface OpenDependencyMap extends Omit<StoredDependencyMap, 'screens'> {
  readonly screens: Map<string, ScreenDependencies>
}

interface VisualChange {
  readonly path: string
  readonly before?: string | null
  readonly after?: string | null
}

interface VisualImpact {
  readonly full: boolean
  readonly fullReasons: readonly string[]
  readonly screens: ReadonlyMap<string, readonly string[]>
  readonly ignored: readonly string[]
  readonly neutral: readonly string[]
}

export const visualPath: RegExp

export function parseImageName(file: string): ParsedImageName | null

export function buildDependencyMap(
  records: Iterable<CaptureDependencies>,
  inventory: ScreenSuites,
  metadata?: MapMetadata,
): StoredDependencyMap

export function openDependencyMap(map: StoredDependencyMap): OpenDependencyMap

export function analyzeImpact(options: {
  readonly map: Pick<OpenDependencyMap, 'screens'>
  readonly changes: Iterable<VisualChange>
  readonly inventory: ScreenSuites
  readonly tooling: ToolingIndex
}): VisualImpact
