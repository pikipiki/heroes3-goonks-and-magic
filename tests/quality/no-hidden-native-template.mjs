import {
  containsHiddenMarkup,
  createNativeMarkupRule,
} from './no-hidden-native-markup.mjs'

function branches(expression) {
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

function possibleText(expression, staticValue) {
  const result = staticValue(expression)
  if (result) return [String(result.value)]
  return branches(expression).flatMap((alternative) =>
    possibleText(alternative, staticValue),
  )
}

function hidesInterpolatedMarkup(expression, staticValue) {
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
  const render = (replacements) =>
    segments.reduce(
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
