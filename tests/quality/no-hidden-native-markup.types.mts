import type { Node } from 'estree'

export type ReadStaticMarkup = (
  expression: Node,
) => { readonly value: unknown } | null

export type HiddenMarkupCheck = (
  expression: Node | undefined,
  readStatic: ReadStaticMarkup,
) => boolean
