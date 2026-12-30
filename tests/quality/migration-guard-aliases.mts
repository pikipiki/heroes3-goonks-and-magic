import typescript from 'typescript'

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

function firstValue(expression: Expression): Expression {
  if (
    typescript.isPropertyAccessExpression(expression) ||
    typescript.isElementAccessExpression(expression)
  ) {
    return firstValue(expression.expression)
  }

  if (typescript.isParenthesizedExpression(expression)) {
    return firstValue(expression.expression)
  }

  if (typescript.isCallExpression(expression)) {
    const callable = expression.expression
    if (!typescript.isIdentifier(callable)) {
      return firstValue(callable)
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
): readonly [Statement, Statement] | undefined {
  const scope = guard.parent
  if (!typescript.isBlock(scope) && !typescript.isSourceFile(scope)) {
    return undefined
  }

  const position = scope.statements.indexOf(guard)
  const prior = scope.statements[position - 1]
  const next = scope.statements[position + 1]

  const hasNeighbours = prior && next

  return hasNeighbours ? [prior, next] : undefined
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

function singleEarlyUse(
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
  if (!safeUseCount || repeated) {
    return undefined
  }

  const expression = statementValue(next)
  const firstUsage = expression && firstValue(expression)

  return firstUsage === usage ? usage : undefined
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

  const [prior, next] = neighbours
  const declaration = localInitializer(prior)
  if (!declaration?.initializer || !typescript.isIdentifier(declaration.name)) {
    return []
  }

  const usage = singleEarlyUse(
    original,
    proposed,
    guard,
    next,
    declaration.name.text,
  )
  if (!usage) {
    return []
  }

  const before = {
    start: prior.getStart(proposed),
    end: prior.getEnd(),
    text: '',
  }
  const initializer = declaration.initializer
  const isCall = typescript.isCallExpression(initializer)
  const simpleCall = isCall && !typescript.isOptionalChain(initializer)
  const primary = typescript.isIdentifier(initializer) || simpleCall
  if (!primary) {
    return []
  }

  const replacement = {
    start: usage.getStart(proposed),
    end: usage.getEnd(),
    text: initializer.getText(proposed),
  }

  return [before, replacement]
}
