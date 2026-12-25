import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

const TEXT_THAT_CAN_BE_EMPTY = new Set(['alt', 'value'])
const MARKER = /^(?:aria|data)-/u

function isEmptyText(node: TSESTree.Node | null): boolean {
  return node?.type === 'Literal' && node.value === ''
}

function canBeEmpty(node: TSESTree.Node | null): boolean {
  if (node?.type === 'JSXExpressionContainer') {
    return canBeEmpty(node.expression)
  }

  if (node?.type === 'ConditionalExpression') {
    return isEmptyText(node.consequent) || isEmptyText(node.alternate)
  }

  if (node?.type === 'LogicalExpression') {
    return isEmptyText(node.right)
  }

  return isEmptyText(node)
}

function checkEmptyProps(
  context: Readonly<TSESLint.RuleContext<'empty', []>>,
): TSESLint.RuleListener {
  function checkProp(node: TSESTree.JSXAttribute): void {
    const isTextProp =
      node.name.type === 'JSXIdentifier' &&
      TEXT_THAT_CAN_BE_EMPTY.has(node.name.name)

    if (!isTextProp && canBeEmpty(node.value)) {
      context.report({ node, messageId: 'empty' })
    }
  }

  function checkMarker(node: TSESTree.Property): void {
    const { key: name, value } = node
    const isMarker = name.type === 'Literal' && MARKER.test(String(name.value))

    if (isMarker && canBeEmpty(value)) {
      context.report({ node, messageId: 'empty' })
    }
  }

  return { JSXAttribute: checkProp, Property: checkMarker }
}

export const filledProps: TSESLint.RuleModule<'empty'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      empty:
        'Write a marker alone, as data-ready, and leave out a prop without a value',
    },
  },
  create: checkEmptyProps,
}
