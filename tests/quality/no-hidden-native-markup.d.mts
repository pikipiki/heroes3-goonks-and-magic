import type { Rule } from 'eslint'
import type { Node } from 'estree'

export type ReadStaticMarkup = (
  expression: Node,
) => { readonly value: unknown } | null

type HiddenMarkupCheck = (
  expression: Node | undefined,
  readStatic: ReadStaticMarkup,
) => boolean

export function containsHiddenMarkup(markup: unknown): boolean

export function createNativeMarkupRule(
  hidesMarkup: HiddenMarkupCheck,
): Rule.RuleModule

declare const rule: Rule.RuleModule

export default rule
