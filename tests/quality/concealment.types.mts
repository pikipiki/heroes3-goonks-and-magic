export type StyleVariables = Map<string, Set<string>>
export type KnownVariables = ReadonlyMap<string, ReadonlySet<string>>

export interface ConcealmentIdentity {
  readonly file: string
  readonly scope: string
  readonly declaration: string
}

export interface ConcealmentFinding extends ConcealmentIdentity {
  readonly line: number
}

export interface ConcealmentException extends ConcealmentIdentity {
  readonly reason?: string | undefined
}

export interface CssLength {
  amount: number
  unit: string
}

export type Edge = CssLength | null | undefined
export type Meets = (start: Edge, end: Edge) => boolean | null | undefined

export interface CssCall {
  name: string
  content: string
}

export interface VariableReference {
  before: string
  after: string
  name: string
  fallback: string[]
}

export type StyleCheck = (
  property: string,
  value: string,
  variables: KnownVariables,
) => boolean

export type GitReader = (args: string[]) => string
export interface StyleSource {
  file: string
  text: string
}
