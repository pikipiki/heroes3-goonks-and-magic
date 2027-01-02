import type { BaseNode, Expression } from 'estree'

export interface VisibilityProps {
  hidden?: unknown
  style?: unknown
  sx?: unknown
}

export interface Attribute extends BaseNode {
  type: 'JSXAttribute'
  name: { name: string | { name: string } }
  value: { expression?: Expression; value?: unknown } | null
}

export interface SpreadAttribute extends BaseNode {
  type: 'JSXSpreadAttribute'
  argument: Expression
}

export interface OpeningElement extends BaseNode {
  type: 'JSXOpeningElement'
  name: { name?: string | { name: string } }
  attributes: (Attribute | SpreadAttribute)[]
}
