type StyleVariables = Map<string, Set<string>>
type KnownVariables = ReadonlyMap<string, ReadonlySet<string>>

interface CssConcealment {
  file: string
  scope: string
  declaration: string
  line: number
}

export function conceals(property: string, value: string): boolean

export function collectVariables(
  css: string,
  variables?: StyleVariables,
): StyleVariables

export function recordVariable(
  variables: StyleVariables,
  name: string,
  value: string,
): void

export function possibleValues(
  value: string,
  variables: KnownVariables,
  visited?: readonly string[],
): string[]

export function concealments(
  css: string,
  file: string,
  variables?: KnownVariables,
): CssConcealment[]
