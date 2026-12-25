import {
  builderName,
  isCollectionStep,
  isSeparateFunction,
  methodName,
} from './collection-steps.mts'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

type ReadabilityRule<Message extends string> = TSESLint.RuleModule<Message>
type ReadabilityContext<Message extends string> = Readonly<
  TSESLint.RuleContext<Message, []>
>

const MOST_STEPS = 2
const EXPRESSION_LIMIT = /Statement$|Declaration$|^Program$/u
const PREDICATE_METHODS = /^(?:every|filter|find|findIndex|findLast|some)$/u
const SEARCH_METHODS = /^(?:includes|indexOf)$/u
const SET_TYPES = /^(?:Readonly)?Set$/u

function endsExpression(node: TSESTree.Node): boolean {
  return EXPRESSION_LIMIT.test(node.type) || isSeparateFunction(node)
}

function outerSteps(node: TSESTree.Node): number {
  let steps = 0
  let outer = node.parent

  while (outer && !endsExpression(outer)) {
    if (isCollectionStep(outer)) {
      steps += 1
    }

    outer = outer.parent
  }

  return steps
}

function checkSteps(
  context: ReadabilityContext<'name'>,
): TSESLint.RuleListener {
  function checkStep(node: TSESTree.Node): void {
    if (isCollectionStep(node) && outerSteps(node) === MOST_STEPS) {
      context.report({ node, messageId: 'name' })
    }
  }

  return {
    ArrayExpression: checkStep,
    CallExpression: checkStep,
    NewExpression: checkStep,
  }
}

export const namedSteps: ReadabilityRule<'name'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      name: 'Name the intermediate collection after what it holds in the game',
    },
  },
  create: checkSteps,
}

function spreadSource(node: TSESTree.Expression): TSESTree.Node | undefined {
  if (node.type === 'ArrayExpression' && node.elements.length === 1) {
    const [element] = node.elements

    return element?.type === 'SpreadElement' ? element.argument : undefined
  }

  if (node.type === 'CallExpression' && builderName(node) === 'Array.from') {
    return node.arguments.length === 1 ? node.arguments[0] : undefined
  }

  return undefined
}

function hasSetType(node: TSESTree.Node): boolean {
  const annotation =
    node.type === 'Identifier' && node.typeAnnotation?.typeAnnotation

  if (!annotation || annotation.type !== 'TSTypeReference') {
    return false
  }

  return (
    annotation.typeName.type === 'Identifier' &&
    SET_TYPES.test(annotation.typeName.name)
  )
}

function createsSet(node: TSESTree.Node): boolean {
  return (
    node.type === 'VariableDeclarator' &&
    node.init?.type === 'NewExpression' &&
    node.init.callee.type === 'Identifier' &&
    node.init.callee.name === 'Set'
  )
}

function checkMembership(
  context: ReadabilityContext<'has'>,
): TSESLint.RuleListener {
  function isKnownSet(node: TSESTree.Identifier): boolean {
    let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(node)

    while (scope && !scope.set.has(node.name)) {
      scope = scope.upper
    }

    const definitions = scope?.set.get(node.name)?.defs ?? []

    return definitions.some(
      (definition) =>
        createsSet(definition.node) || hasSetType(definition.name),
    )
  }

  function checkSearch(node: TSESTree.CallExpression): void {
    const { callee } = node
    const searches = SEARCH_METHODS.test(methodName(node) ?? '')

    if (!searches || callee.type !== 'MemberExpression') {
      return
    }

    const source = spreadSource(callee.object)

    if (source?.type === 'Identifier' && isKnownSet(source)) {
      context.report({ node, messageId: 'has' })
    }
  }

  return { CallExpression: checkSearch }
}

export const setMembership: ReadabilityRule<'has'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { has: 'Ask the Set directly with has()' },
  },
  create: checkMembership,
}

function returnsItsParameter(node: TSESTree.Node): boolean {
  if (node.type !== 'ArrowFunctionExpression') {
    return false
  }

  const [parameter] = node.params

  return (
    parameter?.type === 'Identifier' &&
    node.body.type === 'Identifier' &&
    node.body.name === parameter.name
  )
}

function checkPredicates(
  context: ReadabilityContext<'condition'>,
): TSESLint.RuleListener {
  function checkCall(node: TSESTree.CallExpression): void {
    const [predicate] = node.arguments

    if (!predicate || !PREDICATE_METHODS.test(methodName(node) ?? '')) {
      return
    }

    const convertsToBoolean =
      predicate.type === 'Identifier' && predicate.name === 'Boolean'

    if (convertsToBoolean || returnsItsParameter(predicate)) {
      context.report({ node: predicate, messageId: 'condition' })
    }
  }

  return { CallExpression: checkCall }
}

export const explicitPredicates: ReadabilityRule<'condition'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      condition: 'Write the condition that keeps the element, not Boolean',
    },
  },
  create: checkPredicates,
}
