import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

type NestedContext = Readonly<TSESLint.RuleContext<'outside', []>>
type Variable = TSESLint.Scope.Variable
type Reference = TSESLint.Scope.Reference
type OuterReference = Reference & { readonly resolved: Variable }

const MOST_VALUES_GIVEN = 2
const FUNCTION = /^(?:FunctionDeclaration|(?:Arrow)?FunctionExpression)$/u
const FUNCTION_VALUE = /^(?:Arrow)?FunctionExpression$/u
const TIED_VALUES = /^(?:Parameter|FunctionName)$/u
const COLLECTION_CALLBACK =
  /^(?:every|filter|find|findIndex|flatMap|forEach|map|reduce|some|toSorted)$/u

function enclosingFunction(
  node: TSESTree.Node,
): TSESTree.Node | null | undefined {
  let outer: TSESTree.Node | null | undefined = node.parent

  while (outer && !FUNCTION.test(outer.type)) {
    outer = outer.parent
  }

  return outer
}

function isCollectionCallback(node: TSESTree.Node): boolean {
  const call = node.parent

  return (
    call?.type === 'CallExpression' &&
    call.arguments.some((argument) => argument === node) &&
    call.callee.type === 'MemberExpression' &&
    call.callee.property.type === 'Identifier' &&
    COLLECTION_CALLBACK.test(call.callee.property.name)
  )
}

function isCalled(node: TSESTree.Node): boolean {
  const call = node.parent

  return call?.type === 'CallExpression' && call.callee === node
}

function staysInside({ references }: Variable): boolean {
  const uses = references.filter((reference) => reference.isRead())

  return uses.every(
    ({ identifier }) =>
      isCalled(identifier) || isCollectionCallback(identifier),
  )
}

function isOuterValue(reference: Reference): reference is OuterReference {
  const kind = reference.resolved?.scope.type

  return kind !== undefined && kind !== 'global' && kind !== 'module'
}

function isTiedToPlace(reference: OuterReference): boolean {
  const { defs: definitions } = reference.resolved
  const isGiven = definitions.some(({ type }) => TIED_VALUES.test(type))

  return reference.isWrite() || isGiven
}

function canMoveOut(
  name: Variable,
  { through }: TSESLint.Scope.Scope,
  isCalculation: boolean,
): boolean {
  const outerReferences = through
    .filter(isOuterValue)
    .filter(({ resolved }) => resolved !== name)
  const outerValues = new Set(outerReferences.map(({ resolved }) => resolved))

  if (outerValues.size === 0) {
    return true
  }

  if (!isCalculation || outerValues.size > MOST_VALUES_GIVEN) {
    return false
  }

  return staysInside(name) && !outerReferences.some(isTiedToPlace)
}

function checkNestedFunctions(context: NestedContext): TSESLint.RuleListener {
  const { sourceCode } = context
  const calculations = new Set<TSESTree.Node>()

  function checkFunction(
    declaration: TSESTree.FunctionDeclaration | TSESTree.VariableDeclarator,
    body: TSESTree.Node,
  ): void {
    if (!enclosingFunction(declaration)) {
      return
    }

    const name = sourceCode.getDeclaredVariables?.(declaration)[0]
    const scope = sourceCode.getScope(body)

    if (name && canMoveOut(name, scope, calculations.has(body))) {
      context.report({ node: declaration, messageId: 'outside' })
    }
  }

  function noteResult(node: TSESTree.ReturnStatement): void {
    const owner = enclosingFunction(node)

    if (node.argument && owner) {
      calculations.add(owner)
    }
  }

  function noteShortResult(node: TSESTree.ArrowFunctionExpression): void {
    if (node.body.type !== 'BlockStatement') {
      calculations.add(node)
    }
  }

  function checkDeclaration(node: TSESTree.FunctionDeclaration): void {
    checkFunction(node, node)
  }

  function checkConstant(node: TSESTree.VariableDeclarator): void {
    if (node.parent.kind !== 'const') {
      return
    }

    if (node.init && FUNCTION_VALUE.test(node.init.type)) {
      checkFunction(node, node.init)
    }
  }

  return {
    ReturnStatement: noteResult,
    ArrowFunctionExpression: noteShortResult,
    'FunctionDeclaration:exit': checkDeclaration,
    'VariableDeclarator:exit': checkConstant,
  }
}

export const outerFunctions: TSESLint.RuleModule<'outside'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      outside: 'Move this function outside and give it the values it reads',
    },
  },
  create: checkNestedFunctions,
}
