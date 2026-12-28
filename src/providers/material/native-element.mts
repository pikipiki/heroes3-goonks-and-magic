import { createElement } from 'react'

import type { ElementType } from 'react'
import type { ReactElement } from 'react'
import type { ReactNode } from 'react'

export function nativeElement(
  component: ElementType,
  attributes: object | null,
  ...children: ReactNode[]
): ReactElement {
  return createElement(component, attributes, ...children)
}

export function requireNativeElement<NodeType extends Element>(
  node: NodeType | null,
): NodeType {
  if (!node) {
    throw new Error('Material element did not mount')
  }

  return node
}
