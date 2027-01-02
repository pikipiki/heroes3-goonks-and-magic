import type { Expression, Node } from 'typescript'

export interface ScriptStyle {
  name: string
  value: Expression
}

export type VisitStyle = (
  node: Node,
  property: string,
  values: string[],
) => void
export type VisitText = (node: Node, text: string) => void
