import type { ChildNode } from 'postcss'

export interface StyleEntry {
  signature: string
  global: boolean
  selectors: (string | string[])[]
  parents: string[][]
}

export type VisitStyles = (
  container: { readonly nodes: readonly ChildNode[] | undefined },
  context: string,
  parents: string[][],
) => void

export type ScreenDependencies = Iterable<
  readonly [string, { readonly tokens: ReadonlySet<string> }]
>

export interface StyleImpact {
  impacted: Map<string, string[]>
  changedRules: number
}
