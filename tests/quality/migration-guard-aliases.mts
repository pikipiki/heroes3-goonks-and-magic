import typescript from 'typescript'
import { fixedStringKey } from './migration-guard-fixed-key.mts'

import type {
  Expression,
  IfStatement,
  Node,
  SourceFile,
  Statement,
} from 'typescript'

import type { GuardEdit } from './migration-guard-aliases.types.mts'

function identifiers(root: Node, name: string): typescript.Identifier[] {
  const matches: typescript.Identifier[] = []

  function visit(node: Node): void {
    if (typescript.isIdentifier(node) && node.text === name) {
      matches.push(node)
    }

    typescript.forEachChild(node, visit)
  }

  visit(root)

  return matches
}

function callsNamedMethod(name: typescript.Identifier): boolean {
  const { parent } = name
  const access =
    typescript.isPropertyAccessExpression(parent) && parent.expression === name
  const invoked = access && typescript.isCallExpression(parent.parent)

  return invoked && parent.parent.expression === parent
}

function trustedVitestImport(root: SourceFile, symbol: string): boolean {
  const names = identifiers(root, symbol)
  const bindings = names.filter((name) =>
    typescript.isImportSpecifier(name.parent),
  )
  const [binding] = bindings
  if (bindings.length !== 1 || !binding) {
    return false
  }

  const specifier = binding.parent
  if (!typescript.isImportSpecifier(specifier)) {
    return false
  }

  const declaration = specifier.parent.parent.parent
  const path = declaration.moduleSpecifier
  const fromVitest = typescript.isStringLiteral(path) && path.text === 'vitest'
  const valueBinding =
    !specifier.isTypeOnly && !specifier.parent.parent.isTypeOnly
  const unaliased = !specifier.propertyName && specifier.name === binding
  const validBinding = fromVitest && valueBinding && unaliased
  if (!validBinding) {
    return false
  }

  return names.every((name) => {
    const parent = name.parent
    const directCall =
      typescript.isCallExpression(parent) && parent.expression === name

    const knownReference = binding === name || directCall

    return knownReference || callsNamedMethod(name)
  })
}

function importedNodeAssert(root: SourceFile): boolean {
  const names = identifiers(root, 'assert')
  const bindings = names.filter((name) =>
    typescript.isImportClause(name.parent),
  )
  const [binding] = bindings
  if (bindings.length !== 1 || !binding) {
    return false
  }

  const clause = binding.parent
  if (!typescript.isImportClause(clause) || clause.name !== binding) {
    return false
  }

  const path = clause.parent.moduleSpecifier
  const strictModule =
    typescript.isStringLiteral(path) && path.text === 'node:assert/strict'
  if (clause.isTypeOnly || !strictModule) {
    return false
  }

  return names.every((name) => {
    if (name === binding) {
      return true
    }

    const { parent } = name
    const directCall =
      typescript.isCallExpression(parent) && parent.expression === name

    return directCall || callsNamedMethod(name)
  })
}

export function checksVitestMock(
  expression: Expression,
  isReference: (expression: Expression) => boolean,
): boolean {
  if (
    !typescript.isCallExpression(expression) ||
    typescript.isOptionalChain(expression)
  ) {
    return false
  }

  const method = expression.expression
  const access = typescript.isPropertyAccessExpression(method)
  if (!access || method.name.text !== 'isMockFunction') {
    return false
  }

  const receiver = method.expression
  const [value] = expression.arguments
  const usesVitest = typescript.isIdentifier(receiver) && receiver.text === 'vi'
  const checksReference = expression.arguments.length === 1 && value
  if (!usesVitest || !checksReference) {
    return false
  }

  return (
    isReference(value) && trustedVitestImport(expression.getSourceFile(), 'vi')
  )
}

function trustedAssertionCall(
  callable: Expression,
  trustedExpect: boolean,
  trustedAssert: boolean,
): boolean {
  if (typescript.isIdentifier(callable)) {
    return trustedExpect && callable.text === 'expect'
  }

  const method =
    typescript.isPropertyAccessExpression(callable) &&
    !typescript.isOptionalChain(callable)
  if (!trustedAssert || !method) {
    return false
  }

  const receiver = callable.expression

  return typescript.isIdentifier(receiver) && receiver.text === 'assert'
}

function firstValue(
  expression: Expression,
  trustedExpect: boolean,
  trustedAssert: boolean,
): Expression {
  if (
    typescript.isPropertyAccessExpression(expression) ||
    typescript.isElementAccessExpression(expression)
  ) {
    return firstValue(expression.expression, trustedExpect, trustedAssert)
  }

  if (typescript.isParenthesizedExpression(expression)) {
    return firstValue(expression.expression, trustedExpect, trustedAssert)
  }

  if (typescript.isArrayLiteralExpression(expression)) {
    const [first] = expression.elements

    return first === undefined
      ? expression
      : firstValue(first, trustedExpect, trustedAssert)
  }

  if (typescript.isSpreadElement(expression)) {
    return firstValue(expression.expression, trustedExpect, trustedAssert)
  }

  if (typescript.isCallExpression(expression)) {
    const callable = expression.expression
    const [argument] = expression.arguments
    const canReadArgument = trustedAssertionCall(
      callable,
      trustedExpect,
      trustedAssert,
    )
    const plainArgument = argument && !typescript.isSpreadElement(argument)
    if (canReadArgument && plainArgument) {
      return firstValue(argument, trustedExpect, trustedAssert)
    }

    if (!typescript.isIdentifier(callable)) {
      return firstValue(callable, trustedExpect, trustedAssert)
    }
  }

  return expression
}

function statementValue(statement: Statement): Expression | undefined {
  if (
    typescript.isExpressionStatement(statement) ||
    typescript.isReturnStatement(statement)
  ) {
    return statement.expression
  }

  if (!typescript.isVariableStatement(statement)) {
    return undefined
  }

  const declarations = statement.declarationList.declarations
  const [declaration] = declarations

  return declarations.length === 1 ? declaration?.initializer : undefined
}

function neighbouringStatements(
  guard: IfStatement,
): readonly [Statement, Statement, readonly Statement[]] | undefined {
  const scope = guard.parent
  if (!typescript.isBlock(scope) && !typescript.isSourceFile(scope)) {
    return undefined
  }

  const position = scope.statements.indexOf(guard)
  const prior = scope.statements[position - 1]
  const next = scope.statements[position + 1]

  const hasNeighbours = prior && next

  return hasNeighbours ? [prior, next, scope.statements] : undefined
}

function localInitializer(
  statement: Statement,
): typescript.VariableDeclaration | undefined {
  if (!typescript.isVariableStatement(statement)) {
    return undefined
  }

  const { declarations, flags } = statement.declarationList
  if (declarations.length !== 1 || !(flags & typescript.NodeFlags.Const)) {
    return undefined
  }

  return declarations[0]
}

function guardUse(
  original: SourceFile,
  proposed: SourceFile,
  guard: IfStatement,
  next: Statement,
  name: string,
): typescript.Identifier | undefined {
  if (identifiers(original, name).length > 0) {
    return undefined
  }

  const [usage, repeated] = identifiers(next, name)
  const guardUses = identifiers(guard.expression, name).length
  const uses = identifiers(proposed, name).length
  const safeUseCount = guardUses > 0 && uses === guardUses + 2
  const isSingleUse = safeUseCount && !repeated

  return isSingleUse ? usage : undefined
}

export function additionalGuardAliasEdits(
  original: SourceFile,
  proposed: SourceFile,
  guard: IfStatement,
): GuardEdit[] {
  const neighbours = neighbouringStatements(guard)
  if (!neighbours) {
    return []
  }

  const [prior, next, statements] = neighbours
  const declaration = localInitializer(prior)
  if (!declaration?.initializer || !typescript.isIdentifier(declaration.name)) {
    return []
  }

  const usage = guardUse(original, proposed, guard, next, declaration.name.text)
  if (!usage) {
    return []
  }

  const initializer = declaration.initializer
  const preceding = statements
    .slice(0, statements.indexOf(prior))
    .map(localInitializer)
  const safeKey = fixedStringKey(initializer, usage, next, preceding)
  const expression = statementValue(next)
  const trustedExpect = trustedVitestImport(proposed, 'expect')
  const trustedAssert = importedNodeAssert(proposed)
  const firstUsage =
    expression && firstValue(expression, trustedExpect, trustedAssert)
  if (firstUsage !== usage && !safeKey) {
    return []
  }

  const before = {
    start: prior.getStart(proposed),
    end: prior.getEnd(),
    text: '',
  }
  const isCallOrAccess =
    typescript.isCallExpression(initializer) ||
    typescript.isPropertyAccessExpression(initializer) ||
    typescript.isElementAccessExpression(initializer)
  const directValue = isCallOrAccess && !typescript.isOptionalChain(initializer)
  const directAwait = typescript.isAwaitExpression(initializer)
  const localOrAccess = typescript.isIdentifier(initializer) || directValue
  const firstValueInitializer = localOrAccess || directAwait
  const primary = firstValueInitializer || safeKey
  if (!primary) {
    return []
  }

  const originalExpression = initializer.getText(proposed)
  const replacement = {
    start: usage.getStart(proposed),
    end: usage.getEnd(),
    text: directAwait ? '(' + originalExpression + ')' : originalExpression,
  }

  return [before, replacement]
}
