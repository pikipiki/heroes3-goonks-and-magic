import type { TSESTree } from '@typescript-eslint/utils'

const COLLECTION_METHODS = new Set([
  'concat',
  'every',
  'filter',
  'find',
  'findIndex',
  'findLast',
  'flat',
  'flatMap',
  'map',
  'reduce',
  'reduceRight',
  'some',
  'sort',
  'toReversed',
  'toSorted',
])

const COLLECTION_BUILDERS = new Set([
  'Array.from',
  'Object.entries',
  'Object.fromEntries',
  'Object.keys',
  'Object.values',
])

const COLLECTION_CLASSES = new Set(['Map', 'Set'])

export function methodName({
  callee,
}: TSESTree.CallExpression): string | undefined {
  if (
    callee.type !== 'MemberExpression' ||
    callee.property.type !== 'Identifier'
  ) {
    return undefined
  }

  return callee.property.name
}

export function builderName({
  callee,
}: TSESTree.CallExpression): string | undefined {
  if (
    callee.type !== 'MemberExpression' ||
    callee.object.type !== 'Identifier' ||
    callee.property.type !== 'Identifier'
  ) {
    return undefined
  }

  return `${callee.object.name}.${callee.property.name}`
}

function isCollectionCall(node: TSESTree.CallExpression): boolean {
  const method = methodName(node)
  const builder = builderName(node)
  const isMethod = method !== undefined && COLLECTION_METHODS.has(method)
  const isBuilder = builder !== undefined && COLLECTION_BUILDERS.has(builder)

  return isMethod || isBuilder
}

function buildsCollection(node: TSESTree.NewExpression): boolean {
  return (
    node.callee.type === 'Identifier' &&
    COLLECTION_CLASSES.has(node.callee.name) &&
    node.arguments.length > 0
  )
}

export function isCollectionStep(node: TSESTree.Node): boolean {
  if (node.type === 'CallExpression') {
    return isCollectionCall(node)
  }

  if (node.type === 'NewExpression') {
    return buildsCollection(node)
  }

  return (
    node.type === 'ArrayExpression' &&
    node.elements.some((element) => element?.type === 'SpreadElement')
  )
}

export function isSeparateFunction(node: TSESTree.Node): boolean {
  const isArrow = node.type === 'ArrowFunctionExpression'
  const isFunction =
    isArrow ||
    node.type === 'FunctionExpression' ||
    node.type === 'FunctionDeclaration'

  return isFunction && node.body.type === 'BlockStatement'
}
