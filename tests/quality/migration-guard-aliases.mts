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

function importedVitestExpect(root: SourceFile): boolean {
  const expectNames = identifiers(root, 'expect')
  const bindings = expectNames.filter((name) =>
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

  return expectNames.every((name) => {
    const parent = name.parent
    const directCall =
      typescript.isCallExpression(parent) && parent.expression === name

    return binding === name || directCall
  })
}

function firstValue(
  expression: Expression,
  trustedExpect: boolean,
): Expression {
  if (
    typescript.isPropertyAccessExpression(expression) ||
    typescript.isElementAccessExpression(expression)
  ) {
    return firstValue(expression.expression, trustedExpect)
  }

  if (typescript.isParenthesizedExpression(expression)) {
    return firstValue(expression.expression, trustedExpect)
  }

  if (typescript.isArrayLiteralExpression(expression)) {
    const [first] = expression.elements

    return first === undefined ? expression : firstValue(first, trustedExpect)
  }

  if (typescript.isSpreadElement(expression)) {
    return firstValue(expression.expression, trustedExpect)
  }

  if (typescript.isCallExpression(expression)) {
    const callable = expression.expression
    if (!typescript.isIdentifier(callable)) {
      return firstValue(callable, trustedExpect)
    }

    const [argument] = expression.arguments
    const canReadArgument = trustedExpect && callable.text === 'expect'
    const plainArgument = argument && !typescript.isSpreadElement(argument)
    if (canReadArgument && plainArgument) {
      return firstValue(argument, trustedExpect)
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
  const trustedExpect = importedVitestExpect(proposed)
  const firstUsage = expression && firstValue(expression, trustedExpect)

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
  const isCallOrAccess =
    typescript.isCallExpression(initializer) ||
    typescript.isPropertyAccessExpression(initializer) ||
    typescript.isElementAccessExpression(initializer)
  const directValue = isCallOrAccess && !typescript.isOptionalChain(initializer)
  const primary = typescript.isIdentifier(initializer) || directValue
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
