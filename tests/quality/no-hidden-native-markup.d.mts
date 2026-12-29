import type { Rule } from 'eslint'

type ReadStaticMarkup = (
  expression: Rule.Node,
) => { readonly value: unknown } | null

type HiddenMarkupCheck = (
  expression: Rule.Node | undefined,
  readStatic: ReadStaticMarkup,
) => boolean

export function containsHiddenMarkup(markup: unknown): boolean

export function createNativeMarkupRule(
  hidesMarkup: HiddenMarkupCheck,
): Rule.RuleModule

declare const rule: Rule.RuleModule

export default rule
