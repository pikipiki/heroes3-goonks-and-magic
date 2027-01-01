export type ScreenSuites = Readonly<Record<string, readonly string[]>>

export interface ToolingIndex {
  readonly full: ReadonlySet<string>
  readonly suitesByFile: ReadonlyMap<string, readonly string[]>
}

export type ExternalInputs = readonly (readonly [
  prefix: string,
  suites: readonly string[],
])[]
