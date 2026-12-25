import { isCollectionStep, isSeparateFunction } from './collection-steps.mts'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

type ReturnRule<Message extends string> = TSESLint.RuleModule<Message>
type ReturnContext<Message extends string> = Readonly<
  TSESLint.RuleContext<Message, []>
>
type NodeCheck = (node: TSESTree.Node) => boolean

const MOST_STEPS = 1
const MOST_CONDITIONS = 2
const NAMED_PART = /^JSX|^ObjectExpression$/u
const CONDITION = /^(?:LogicalExpression|ConditionalExpression)$/u
const PLAIN_VALUE = /^(?:Identifier|Literal|ThisExpression)$/u

function isNode(value: unknown): value is TSESTree.Node {
  return typeof value === 'object' && value !== null && 'type' in value
}

function childNodes(
  node: TSESTree.Node,
  visitorKeys: TSESLint.SourceCode.VisitorKeys,
): TSESTree.Node[] {
  const childKeys = new Set(visitorKeys[node.type])
  const fields: readonly [string, unknown][] = Object.entries(node)
  const childFields = fields.filter(([fieldName]) => childKeys.has(fieldName))
  const children = childFields.flatMap(([, value]) => value)

  return children.filter(isNode)
}

function startsCondition(node: TSESTree.Node): boolean {
  const continuesParent =
    node.type === 'LogicalExpression' &&
    node.parent.type === 'LogicalExpression' &&
    node.parent.operator === node.operator

  return CONDITION.test(node.type) && !continuesParent
}

function checkReturns(
  context: ReturnContext<'prepare'>,
): TSESLint.RuleListener {
  const { visitorKeys } = context.sourceCode

  function countParts(node: TSESTree.Node, isCounted: NodeCheck): number {
    if (NAMED_PART.test(node.type) || isSeparateFunction(node)) {
      return 0
    }

    let count = Number(isCounted(node))

    for (const child of childNodes(node, visitorKeys)) {
      count += countParts(child, isCounted)
    }

    return count
  }

  function checkReturned({ argument }: TSESTree.ReturnStatement): void {
    if (!argument) {
      return
    }

    const steps = countParts(argument, isCollectionStep)
    const conditions = countParts(argument, startsCondition)

    if (steps > MOST_STEPS || conditions > MOST_CONDITIONS) {
      context.report({ node: argument, messageId: 'prepare' })
    }
  }

  return { ReturnStatement: checkReturned }
}

export const simpleReturns: ReturnRule<'prepare'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      prepare: 'Prepare this value in named constants, then return it',
    },
  },
  create: checkReturns,
}

function isPlainMember(node: TSESTree.Node): boolean {
  if (node.type === 'MemberExpression') {
    return !node.computed && isPlainMember(node.object)
  }

  return PLAIN_VALUE.test(node.type)
}

function checkReturnedObjects(
  context: ReturnContext<'constant'>,
): TSESLint.RuleListener {
  function checkValue(node: TSESTree.Node): void {
    if (node.type === 'ObjectExpression') {
      checkObject(node)
    } else if (!isPlainMember(node)) {
      context.report({ node, messageId: 'constant' })
    }
  }

  function checkObject({ properties }: TSESTree.ObjectExpression): void {
    for (const property of properties) {
      checkValue(
        property.type === 'SpreadElement' ? property.argument : property.value,
      )
    }
  }

  function checkReturned({ argument }: TSESTree.ReturnStatement): void {
    if (argument?.type === 'ObjectExpression') {
      checkObject(argument)
    }
  }

  return { ReturnStatement: checkReturned }
}

export const plainReturnedObjects: ReturnRule<'constant'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      constant: 'Give this value to a named constant, then return its name',
    },
  },
  create: checkReturnedObjects,
}
