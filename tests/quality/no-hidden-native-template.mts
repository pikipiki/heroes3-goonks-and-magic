import {
  containsHiddenMarkup,
  createNativeMarkupRule,
} from './no-hidden-native-markup.mts'

import type { Expression, Node } from 'estree'
import type { ReadStaticMarkup } from './no-hidden-native-markup.types.mts'

function branches(expression: Node): Expression[] {
  if (expression.type === 'ConditionalExpression') {
    return [expression.consequent, expression.alternate]
  }
  if (expression.type === 'LogicalExpression') {
    return expression.operator === '&&'
      ? [expression.right]
      : [expression.left, expression.right]
  }
  return []
}

function possibleText(
  expression: Expression,
  staticValue: ReadStaticMarkup,
): string[] {
  const result = staticValue(expression)
  if (result) return [String(result.value)]
  return branches(expression).flatMap((alternative) =>
    possibleText(alternative, staticValue),
  )
}

function hidesInterpolatedMarkup(
  expression: Node | undefined,
  staticValue: ReadStaticMarkup,
): boolean {
  if (!expression || expression.type === 'SpreadElement') return false
  if (staticValue(expression)) return false
  if (expression.type !== 'TemplateLiteral') {
    return branches(expression).some((alternative) =>
      hidesInterpolatedMarkup(alternative, staticValue),
    )
  }

  const segments = expression.quasis.map(({ value }) => value.cooked)
  const values = expression.expressions.map((part) =>
    possibleText(part, staticValue),
  )
  const fixed = values.map((texts) => texts[0] ?? 'goonk-unknown')
  const render = (replacements: readonly string[]): string =>
    segments.reduce<string>(
      (markup, segment, position) =>
        markup + segment + (replacements[position] ?? ''),
      '',
    )
  if (containsHiddenMarkup(render(fixed))) return true

  return values.some((texts, position) =>
    texts.slice(1).some((value) => {
      const substitutions = fixed.slice()
      substitutions[position] = value
      return containsHiddenMarkup(render(substitutions))
    }),
  )
}

export default createNativeMarkupRule(hidesInterpolatedMarkup)
