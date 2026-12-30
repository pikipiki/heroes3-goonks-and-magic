import typescript from 'typescript'

import { erasedModuleDifference } from './check-erased-module.mts'
import { additionalGuardAliasEdits } from './migration-guard-aliases.mts'

import type {
  BinaryExpression,
  Expression,
  IfStatement,
  Node,
  SourceFile,
} from 'typescript'

const INTRINSIC_TYPES = new Set([
  'Array',
  'Element',
  'Error',
  'Event',
  'HTMLElement',
  'HTMLButtonElement',
  'HTMLCanvasElement',
  'HTMLDialogElement',
  'HTMLInputElement',
  'PointerEvent',
  'MouseEvent',
  'Object',
  'SVGElement',
  'Uint8Array',
])
const TYPEOF_TYPES = new Set([
  'bigint',
  'boolean',
  'function',
  'number',
  'object',
  'string',
  'symbol',
  'undefined',
])

function reference(expression: Expression): boolean {
  if (typescript.isIdentifier(expression)) {
    return true
  }

  if (typescript.isPropertyAccessExpression(expression)) {
    return reference(expression.expression)
  }

  if (!typescript.isElementAccessExpression(expression)) {
    return false
  }

  const { argumentExpression: index } = expression
  const literalIndex =
    typescript.isNumericLiteral(index) || typescript.isStringLiteral(index)
  const supportedIndex = literalIndex || typescript.isIdentifier(index)

  return supportedIndex && reference(expression.expression)
}

function absence(expression: Expression): boolean {
  return (
    expression.kind === typescript.SyntaxKind.NullKeyword ||
    (typescript.isIdentifier(expression) && expression.text === 'undefined')
  )
}

function typeComparison(left: Expression, right: Expression): boolean {
  const typeofCheck =
    typescript.isTypeOfExpression(left) && reference(left.expression)
  const knownType =
    typescript.isStringLiteral(right) && TYPEOF_TYPES.has(right.text)

  return typeofCheck && knownType
}

function binaryCheck(expression: BinaryExpression, negated: boolean): boolean {
  const { left, right, operatorToken } = expression
  const kind = operatorToken.kind
  const combinesChecks =
    kind === typescript.SyntaxKind.AmpersandAmpersandToken ||
    kind === typescript.SyntaxKind.BarBarToken
  if (combinesChecks) {
    return !negated && narrowingCondition(left) && narrowingCondition(right)
  }

  if (kind === typescript.SyntaxKind.EqualsEqualsEqualsToken) {
    const checksAbsence =
      (reference(left) && absence(right)) || (absence(left) && reference(right))

    return !negated && checksAbsence
  }

  if (kind === typescript.SyntaxKind.ExclamationEqualsEqualsToken) {
    const checksType =
      typeComparison(left, right) || typeComparison(right, left)

    return !negated && checksType
  }

  if (kind === typescript.SyntaxKind.InKeyword) {
    return negated && typescript.isStringLiteral(left) && reference(right)
  }

  const knownConstructor =
    typescript.isIdentifier(right) && INTRINSIC_TYPES.has(right.text)
  const checksInstance =
    kind === typescript.SyntaxKind.InstanceOfKeyword && reference(left)

  return negated && knownConstructor && checksInstance
}

function narrowingCondition(expression: Expression, negated = false): boolean {
  if (typescript.isParenthesizedExpression(expression)) {
    return narrowingCondition(expression.expression, negated)
  }

  if (typescript.isPrefixUnaryExpression(expression)) {
    const validNegation =
      !negated && expression.operator === typescript.SyntaxKind.ExclamationToken

    return validNegation && narrowingCondition(expression.operand, true)
  }

  return (
    typescript.isBinaryExpression(expression) &&
    binaryCheck(expression, negated)
  )
}

function ordinaryError(expression: Expression): boolean {
  if (!typescript.isNewExpression(expression)) {
    return false
  }

  const { expression: constructor, arguments: args } = expression
  const [message] = args ?? []
  const hasMessage = args?.length === 1 && message !== undefined
  const nativeError =
    typescript.isIdentifier(constructor) && constructor.text === 'Error'

  const literalMessage = hasMessage && typescript.isStringLiteral(message)

  return nativeError && literalMessage
}

function removableGuard(statement: IfStatement): boolean {
  const { thenStatement, elseStatement, expression } = statement
  if (elseStatement || !typescript.isBlock(thenStatement)) {
    return false
  }

  const [body] = thenStatement.statements
  const oneStatement =
    thenStatement.statements.length === 1 && body !== undefined

  const onlyThrows = oneStatement && typescript.isThrowStatement(body)
  const ordinaryThrow = onlyThrows && ordinaryError(body.expression)

  return ordinaryThrow && narrowingCondition(expression)
}

const ASSERTION_NAMES = new Set(['assert', 'expect', 'should'])

function assertionCall(expression: Expression): boolean {
  if (typescript.isIdentifier(expression)) {
    return ASSERTION_NAMES.has(expression.text)
  }

  const property = typescript.isPropertyAccessExpression(expression)
  const call = typescript.isCallExpression(expression)

  return (property || call) && assertionCall(expression.expression)
}

function insideAssertion(node: Node): boolean {
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    if (
      typescript.isCallExpression(ancestor) &&
      assertionCall(ancestor.expression)
    ) {
      return true
    }
  }

  return false
}

function guardNodes(tree: SourceFile): IfStatement[] {
  const guards: IfStatement[] = []

  function visit(node: typescript.Node): void {
    const isGuard = typescript.isIfStatement(node) && removableGuard(node)
    if (isGuard && !insideAssertion(node)) {
      guards.push(node)

      return
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)

  return guards
}

const printer = typescript.createPrinter({ removeComments: true })

function parseSource(source: string): SourceFile {
  return typescript.createSourceFile(
    'guarded-migration.mts',
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
}

function restoredArrowExpression(
  guards: ReadonlySet<IfStatement>,
  clause: IfStatement,
): { body: typescript.Block; expression: Expression } | undefined {
  const block = clause.parent
  if (!typescript.isBlock(block) || !typescript.isArrowFunction(block.parent)) {
    return undefined
  }

  const statements = block.statements.filter((statement) => {
    const removable =
      typescript.isIfStatement(statement) && guards.has(statement)

    return !removable
  })
  const [returned] = statements
  const singleReturn = statements.length === 1 && returned
  const canRestore = singleReturn && typescript.isReturnStatement(returned)

  if (!canRestore || !returned.expression) {
    return undefined
  }

  return { body: block, expression: returned.expression }
}

export function guardedMigrationDifference(
  before: string,
  after: string,
): string | undefined {
  const originalDifference = erasedModuleDifference(before, after)
  if (!originalDifference) {
    return undefined
  }

  const original = parseSource(before)
  const priorGuards = guardNodes(original).map((guard) =>
    printer.printNode(typescript.EmitHint.Unspecified, guard, original),
  )
  const proposed = parseSource(after)
  const newGuards = guardNodes(proposed).filter((guard) => {
    const source = printer.printNode(
      typescript.EmitHint.Unspecified,
      guard,
      proposed,
    )

    return !priorGuards.includes(source)
  })
  const selected = new Set(newGuards)
  const restored = new Set<typescript.Block>()
  const edits = newGuards.flatMap((guard) => {
    const arrow = restoredArrowExpression(selected, guard)
    if (arrow) {
      if (restored.has(arrow.body)) {
        return []
      }

      restored.add(arrow.body)
      const expression = arrow.expression.getText(proposed)
      const text = typescript.isObjectLiteralExpression(arrow.expression)
        ? '(' + expression + ')'
        : expression
      const start = arrow.body.getStart(proposed)
      const finish = arrow.body.getEnd()

      return [{ start, end: finish, text }]
    }

    const strip = {
      start: guard.getStart(proposed),
      end: guard.getEnd(),
      text: '',
    }
    const aliases = additionalGuardAliasEdits(original, proposed, guard)

    return [strip, ...aliases]
  })
  edits.sort((first, second) => second.start - first.start)

  let withoutGuards = after
  let nextStart = after.length
  for (const edit of edits) {
    const { start, end: stop, text } = edit
    if (stop > nextStart) {
      return originalDifference
    }

    const prefix = withoutGuards.slice(0, start)
    const suffix = withoutGuards.slice(stop)
    withoutGuards = prefix + text + suffix
    nextStart = start
  }

  return erasedModuleDifference(before, withoutGuards)
}
