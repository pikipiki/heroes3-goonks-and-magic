import typescript from 'typescript'
import { fixedAccessKey } from './migration-guard-fixed-key.mts'
import {
  identifiers,
  importedNodeAssert,
  readsNumericField,
  usesOnlyMethods,
  trustedNamedImport,
} from './migration-guard-imports.mts'

import type { Expression, IfStatement, SourceFile, Statement } from 'typescript'

import type {
  GuardEdit,
  TrustedInitialCalls,
} from './migration-guard-aliases.types.mts'

const OBJECT_READ_METHODS = ['keys', 'hasOwn', 'values', 'entries', 'assign']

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
    isReference(value) &&
    trustedNamedImport(expression.getSourceFile(), 'vi', 'vitest')
  )
}

function trustedInitialArgument(
  callable: Expression,
  trusted: TrustedInitialCalls,
): boolean {
  if (typescript.isIdentifier(callable)) {
    const isExpect = trusted.expect && callable.text === 'expect'
    const isWithin = trusted.within && callable.text === 'within'

    const isAssert = trusted.assert && callable.text === 'assert'

    const knownAssertion = isExpect || isAssert
    const numericField = trusted.expect && readsNumericField(callable)
    const knownReader = isWithin || numericField

    return knownAssertion || knownReader
  }

  const method =
    typescript.isPropertyAccessExpression(callable) &&
    !typescript.isOptionalChain(callable)
  if (!method) {
    return false
  }

  const receiver = callable.expression

  if (!typescript.isIdentifier(receiver)) {
    return false
  }

  const trustedAssert = trusted.assert && receiver.text === 'assert'
  const nativeJson = trusted.json && receiver.text === 'JSON'
  const trustedParser = nativeJson && callable.name.text === 'parse'
  const nativeBuffer = trusted.buffer && receiver.text === 'Buffer'
  const trustedDecoder = nativeBuffer && callable.name.text === 'from'

  const nativeObject = trusted.objectKeys && receiver.text === 'Object'
  const trustedKeys = nativeObject && callable.name.text === 'keys'
  const trustedRead = trustedKeys || trustedDecoder

  return trustedAssert || trustedParser || trustedRead
}

function firstValue(
  expression: Expression,
  trusted: TrustedInitialCalls,
): Expression {
  if (
    typescript.isPropertyAccessExpression(expression) ||
    typescript.isElementAccessExpression(expression)
  ) {
    return firstValue(expression.expression, trusted)
  }

  if (typescript.isParenthesizedExpression(expression)) {
    return firstValue(expression.expression, trusted)
  }

  if (typescript.isObjectLiteralExpression(expression)) {
    const [property] = expression.properties
    const assignment = property && typescript.isPropertyAssignment(property)
    if (assignment && typescript.isIdentifier(property.name)) {
      return firstValue(property.initializer, trusted)
    }
  }

  if (
    typescript.isTemplateExpression(expression) ||
    typescript.isArrayLiteralExpression(expression)
  ) {
    const [first] = typescript.isTemplateExpression(expression)
      ? expression.templateSpans
      : expression.elements
    if (!first) {
      return expression
    }

    const initial = typescript.isTemplateSpan(first) ? first.expression : first

    return firstValue(initial, trusted)
  }

  if (typescript.isSpreadElement(expression)) {
    return firstValue(expression.expression, trusted)
  }

  if (typescript.isCallExpression(expression)) {
    const callable = expression.expression
    const [argument] = expression.arguments
    const canReadArgument =
      !typescript.isOptionalChain(expression) &&
      trustedInitialArgument(callable, trusted)
    const plainArgument = argument && !typescript.isSpreadElement(argument)
    if (canReadArgument && plainArgument) {
      return firstValue(argument, trusted)
    }

    if (!typescript.isIdentifier(callable)) {
      return firstValue(callable, trusted)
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
  guard: IfStatement | typescript.VariableStatement,
  selected: ReadonlySet<IfStatement>,
):
  | readonly [
      Statement,
      Statement,
      readonly Statement[],
      readonly IfStatement[],
    ]
  | undefined {
  const scope = guard.parent
  if (!typescript.isBlock(scope) && !typescript.isSourceFile(scope)) {
    return undefined
  }

  const position = scope.statements.indexOf(guard)
  if (typescript.isVariableStatement(guard)) {
    const following = scope.statements[position + 1]

    return following ? [guard, following, scope.statements, []] : undefined
  }

  const prior = scope.statements[position - 1]
  const guards = [guard]
  let next = scope.statements[position + guards.length]
  while (next && typescript.isIfStatement(next)) {
    if (!selected.has(next)) {
      break
    }

    guards.push(next)
    next = scope.statements[position + guards.length]
  }

  if (!prior || !next) {
    return undefined
  }

  return [prior, next, scope.statements, guards]
}

function localInitializer(
  statement: Statement,
): typescript.VariableDeclaration | undefined {
  if (!typescript.isVariableStatement(statement)) {
    return undefined
  }

  const { declarations, flags } = statement.declarationList
  if (
    declarations.length !== 1 ||
    (flags & typescript.NodeFlags.BlockScoped) !== typescript.NodeFlags.Const
  ) {
    return undefined
  }

  return declarations[0]
}

function guardUse(
  original: SourceFile,
  proposed: SourceFile,
  guards: readonly IfStatement[],
  next: Statement,
  name: string,
): typescript.Identifier | undefined {
  if (identifiers(original, name).length > 0) {
    return undefined
  }

  const [usage, repeated] = identifiers(next, name)
  const references = guards.map(
    (guard) => identifiers(guard.expression, name).length,
  )
  if (references.includes(0)) {
    return undefined
  }

  const guardUses = references.reduce((total, count) => total + count, 0)
  const uses = identifiers(proposed, name).length
  const safeUseCount = uses === guardUses + 2
  const isSingleUse = safeUseCount && !repeated

  return isSingleUse ? usage : undefined
}

export function guardAliasEdits(
  original: SourceFile,
  proposed: SourceFile,
  guard: IfStatement | typescript.VariableStatement,
  selected: ReadonlySet<IfStatement>,
  guardedValue?: Expression,
): GuardEdit[] {
  const neighbours = neighbouringStatements(guard, selected)
  if (!neighbours) {
    return []
  }

  const [prior, next, statements, guards] = neighbours
  const declaration = localInitializer(prior)
  if (!declaration?.initializer || !typescript.isIdentifier(declaration.name)) {
    return []
  }

  const usage = guardUse(
    original,
    proposed,
    guards,
    next,
    declaration.name.text,
  )
  if (!usage) {
    return []
  }

  const initializer = guardedValue ?? declaration.initializer
  const preceding = statements
    .slice(0, statements.indexOf(prior))
    .map(localInitializer)
  const safeKey = fixedAccessKey(initializer, usage, next, preceding)
  const expression = statementValue(next)
  const trusted = {
    expect: trustedNamedImport(proposed, 'expect', 'vitest'),
    assert: importedNodeAssert(proposed),
    json: usesOnlyMethods(proposed, 'JSON', ['parse', 'stringify']),
    buffer: usesOnlyMethods(proposed, 'Buffer', ['from']),
    objectKeys: usesOnlyMethods(proposed, 'Object', OBJECT_READ_METHODS),
    within: trustedNamedImport(proposed, 'within', 'storybook/test'),
  }
  const firstUsage = expression && firstValue(expression, trusted)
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
  const firstArgument =
    typescript.isCallExpression(usage.parent) &&
    usage.parent.arguments[0] === usage
  const initializerUse = typescript.isVariableDeclaration(usage.parent)
  const standalone = firstArgument || initializerUse
  const needsGrouping = directAwait && !standalone
  const replacement = {
    start: usage.getStart(proposed),
    end: usage.getEnd(),
    text: needsGrouping ? '(' + originalExpression + ')' : originalExpression,
  }

  return [before, replacement]
}
