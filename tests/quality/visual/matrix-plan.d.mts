type BrowserEngine = 'chromium' | 'webkit'
type Language = 'fr' | 'en'

interface Viewport {
  width: number
  height: number
}

interface ScreenFormat {
  widths: readonly number[]
  screens: readonly string[]
}

type MatrixFormats = {
  phone: ScreenFormat
  tablet?: ScreenFormat
  desktop?: ScreenFormat
}

interface ScreenGroup {
  screens: string[]
  suffix: string
}

export interface CaptureSample {
  engine: string
  case: string
  language: string
  viewport: Pick<Viewport, 'width'>
}

export interface ComparisonRecord {
  suite: string
  images: readonly string[]
  captured?: readonly string[]
}

export const gameplayScreens: readonly string[]
export const matrixSuites: readonly string[]
export const engines: readonly BrowserEngine[]
export const languages: readonly Language[]
export const hostedLibraryStates: readonly boolean[]
export const hostedLibraryViewports: readonly Viewport[]

export function isMatrixSuite(suite: string): boolean
export function suiteScreens(suite: string): string[]
export function screenInventory(): Record<string, string[]>
export function suiteFormats(suite: string): MatrixFormats
export function preflightFormats(
  formats: MatrixFormats,
  selection?: string,
): MatrixFormats

export function screenGroups(
  screens: readonly [string, ...string[]],
  options?: { readonly withDiscardedSetup?: boolean },
): [ScreenGroup, ...ScreenGroup[]]
export function screenGroups(
  screens: readonly string[],
  options?: { readonly withDiscardedSetup?: boolean },
): ScreenGroup[]

export function imageFile(
  engine: string,
  screen: string,
  language: string,
  width: number,
): string
export function parseShard(text?: string): { index: number; count: number }
export function hostedLibraryEngines(shard?: string): BrowserEngine[]
export function hostedLibraryCaseName(scenario: {
  browserName: string
  language: string
  viewport: Viewport
  populated: boolean
}): string
export function hostedLibraryCaseNames(shard?: string): string[]
export function captureUnits(
  formats: MatrixFormats,
  shard?: string,
): {
  format: string
  screens: readonly string[]
  width: number
  language: Language
}[]
export function expectedImages(suite: string, shard?: string): string[]
export function capturedImages(
  reports: readonly { samples: readonly CaptureSample[] }[],
): string[]
export function comparisonGaps(records: readonly ComparisonRecord[]): {
  missing: string[]
  repeated: string[]
  unexpected: string[]
  uncaptured: string[]
}
export function pagesComparisons(
  workflow: string,
): Map<string, { artifact: string; folder: string }>
export function captureEnvironment(options: {
  screens: readonly string[]
  format: string
  width: number
  language: string
  engine?: string
  destination: string
  label: string
  captureSource: string
  dependencyDir?: string | undefined
}): NodeJS.ProcessEnv
