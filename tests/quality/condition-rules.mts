import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

const MOST_CONDITIONS = 2
const GIVES_A_NAME =
  /^(?:VariableDeclarator|AssignmentExpression|ReturnStatement|ArrowFunctionExpression)$/u
const DISPLAYED = /^JSX(?:Element|Fragment)$/u

function isChain(node: TSESTree.Node): node is TSESTree.LogicalExpression {
  return node.type === 'LogicalExpression' && node.operator !== '??'
}

function countConditions(node: TSESTree.Node): number {
  if (isChain(node)) {
    return countConditions(node.left) + countConditions(node.right)
  }

  return DISPLAYED.test(node.type) ? 0 : 1
}

function isChoiceTest(node: TSESTree.Node): boolean {
  const { parent } = node

  return parent?.type === 'ConditionalExpression' && parent.test === node
}

function checkConditions(
  context: Readonly<TSESLint.RuleContext<'condition', []>>,
): TSESLint.RuleListener {
  function checkChain(node: TSESTree.LogicalExpression): void {
    const { parent } = node

    if (!isChain(node) || isChain(parent) || GIVES_A_NAME.test(parent.type)) {
      return
    }

    if (isChoiceTest(node) || countConditions(node) > MOST_CONDITIONS) {
      context.report({ node, messageId: 'condition' })
    }
  }

  return { LogicalExpression: checkChain }
}

export const namedConditions: TSESLint.RuleModule<'condition'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      condition: 'Name these conditions in a constant such as isKnownSize',
    },
  },
  create: checkConditions,
}
