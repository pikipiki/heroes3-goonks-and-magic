import type { Page } from 'playwright'

interface ScreenState {
  readonly mode: string
}

interface RecruitmentState extends ScreenState {
  readonly fortFamilies: readonly {
    readonly variants: readonly { readonly name: string }[]
  }[]
}

export type MatrixState = ScreenState | RecruitmentState
export type MatrixCase = readonly [string, MatrixState, ...string[]]

type ViewportKind = 'phone' | 'tablet' | 'desktop'
type Viewport = { readonly width: number; readonly height: number }
type Language = 'fr' | 'en'

export const screenCases: readonly MatrixCase[]
export const supplementalScreenSuites: Readonly<
  Record<string, readonly MatrixCase[]>
>
export const matrixViewports: Readonly<
  Record<ViewportKind, readonly Viewport[]>
>
export function stateFor(entry: undefined): never
export function stateFor(entry: MatrixCase | undefined): MatrixState
export function matrixCasesFor(
  format?: ViewportKind,
  selection?: string,
): MatrixCase[]
export function isSupplementalScreen(screen: string): boolean
export function assertSupplementalScreen(
  page: Page,
  screen: string,
  language: Language,
): Promise<void>
export function assertScreenReceipt(
  page: Page,
  entry: MatrixCase,
  language: Language,
): Promise<void>
export function routeSupplementalScreenAssets(
  page: Page,
  cases: readonly MatrixCase[],
): Promise<void>
