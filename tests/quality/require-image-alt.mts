import {
  isMuiElement,
  jsxAttribute,
  jsxString,
  jsxValue,
} from './jsx-a11y-props.mts'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

function hasAlt(opening: TSESTree.JSXOpeningElement): boolean {
  const value = jsxValue(jsxAttribute(opening, 'alt'))

  if (value?.type === 'Literal') {
    return typeof value.value === 'string'
  }

  if (value?.type === 'Identifier') {
    return value.name !== 'undefined'
  }

  return (
    value !== undefined && value !== null && value.type !== 'UnaryExpression'
  )
}

function createImageAltRule(
  context: TSESLint.RuleContext<'explicitAlt', []>,
): TSESLint.RuleListener {
  function checkOpeningElement(opening: TSESTree.JSXOpeningElement): void {
    const tagName = opening.name
    const native = tagName.type === 'JSXIdentifier' && tagName.name === 'img'
    const target = jsxString(jsxAttribute(opening, 'component'))
    const image =
      native || (target === 'img' && isMuiElement(context, opening, 'Box'))

    if (image && !hasAlt(opening)) {
      context.report({ node: opening, messageId: 'explicitAlt' })
    }
  }

  return { JSXOpeningElement: checkOpeningElement }
}

export const requireImageAlt: TSESLint.RuleModule<'explicitAlt'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      explicitAlt:
        'Give this image an explicit alt. Use alt="" when it is decorative.',
    },
  },
  create: createImageAltRule,
}
