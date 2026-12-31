import type { MatrixCase } from '../../../work/browser-tests/material-screen-cases.mjs'

export type ScreenSuites = Readonly<Record<string, readonly string[]>>

export interface ToolingIndex {
  readonly full: ReadonlySet<string>
  readonly suitesByFile: ReadonlyMap<string, readonly string[]>
}

export const externalInputs: readonly (readonly [
  prefix: string,
  suites: readonly string[],
])[]

export function caseModuleSuites(
  root: string,
  suites: ScreenSuites | Readonly<Record<string, readonly MatrixCase[]>>,
): Promise<Map<string, string[]>>

export function toolingIndex(
  root: string,
  caseSuites: ReadonlyMap<string, readonly string[]>,
): ToolingIndex

export function classifyTooling(
  path: string,
  index: ToolingIndex,
): 'full' | 'neutral' | readonly string[]
