import typescript from 'typescript'

import { erasedModuleDifference } from './check-erased-module.mts'
import {
  guardAliasEdits,
  checksVitestMock,
} from './migration-guard-aliases.mts'
import {
  checksInlineProjects,
  checksMappedRecord,
  guardedDeclarationEdits,
  ordinaryError,
  restoredArrowExpression,
  unwrappedBranchEdits,
} from './migration-guard-blocks.mts'

import { httpResponseLayout } from './migration-http-response.mts'
import { namedOrderDraft } from './migration-named-orders.mts'
import { nativeProbeLayout } from './migration-native-probe.mts'
import { checksRetryObservation } from './migration-reload-guard.mts'
import { additionalRequiredGuardEdits } from './migration-required-guard.mts'

import type {
  BinaryExpression,
  Expression,
  IfStatement,
  Node,
  SourceFile,
} from 'typescript'
import type { GuardEdit } from './migration-guard-aliases.types.mts'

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
  'HTMLSelectElement',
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

  if (negated && checksVitestMock(expression, reference)) {
    return true
  }

  return (
    typescript.isBinaryExpression(expression) &&
    binaryCheck(expression, negated)
  )
}

function removableGuard(statement: IfStatement, target: string): boolean {
  const { thenStatement, elseStatement, expression } = statement
  if (elseStatement || !typescript.isBlock(thenStatement)) {
    return false
  }

  const [body] = thenStatement.statements
  const oneStatement =
    thenStatement.statements.length === 1 && body !== undefined

  const onlyThrows = oneStatement && typescript.isThrowStatement(body)
  const ordinaryThrow = onlyThrows && ordinaryError(body.expression, target)

  return (
    ordinaryThrow &&
    (narrowingCondition(expression) || checksInlineProjects(expression, target))
  )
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

export function insideAssertion(node: Node): boolean {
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

function guardNodes(tree: SourceFile, target: string): IfStatement[] {
  const guards: IfStatement[] = []

  function visit(node: typescript.Node): void {
    if (typescript.isIfStatement(node) && removableGuard(node, target)) {
      const allowed =
        !insideAssertion(node) ||
        checksMappedRecord(node, target, insideAssertion) ||
        checksRetryObservation(node, target, insideAssertion)
      if (allowed) {
        guards.push(node)

        return
      }
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)

  return guards
}

const printer = typescript.createPrinter({ removeComments: true })

function printGuard(guard: IfStatement, tree: SourceFile): string {
  return printer.printNode(typescript.EmitHint.Unspecified, guard, tree)
}

function parseSource(source: string): SourceFile {
  return typescript.createSourceFile(
    'guarded-migration.mts',
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
}

function removeSharedGuards(
  original: SourceFile,
  after: string,
  target: string,
): string | undefined {
  const withSharedGuards = parseSource(after)
  const sharedGuards = additionalRequiredGuardEdits(
    original,
    withSharedGuards,
    target,
    insideAssertion,
  )

  return applyGuardEdits(after, sharedGuards)
}

export function guardedMigrationDifference(
  initial: string,
  after: string,
  target = '',
): string | undefined {
  const named = namedOrderDraft(initial, target, after)
  const probe = nativeProbeLayout(named, target, after)
  const before = httpResponseLayout(probe, target, after)
  const originalDifference = erasedModuleDifference(before, after)
  if (!originalDifference) {
    return undefined
  }

  const original = parseSource(before)
  const priorGuards = guardNodes(original, target).map((guard) =>
    printGuard(guard, original),
  )
  const withoutSharedGuards = removeSharedGuards(original, after, target)
  if (withoutSharedGuards === undefined) {
    return originalDifference
  }

  const proposed = parseSource(withoutSharedGuards)
  const newGuards = guardNodes(proposed, target).filter(
    (guard) => !priorGuards.includes(printGuard(guard, proposed)),
  )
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
    const aliases = guardAliasEdits(original, proposed, guard, selected)

    return [strip, ...aliases]
  })
  const withoutGuards = applyGuardEdits(withoutSharedGuards, edits)
  if (withoutGuards === undefined) {
    return originalDifference
  }

  const difference = erasedModuleDifference(before, withoutGuards)
  if (!difference) {
    return undefined
  }

  const declarations = guardedDeclarationEdits(edits, selected)
  if (declarations.length) {
    const joined = applyGuardEdits(withoutSharedGuards, [
      ...edits,
      ...declarations,
    ])
    if (joined !== undefined && !erasedModuleDifference(before, joined)) {
      return undefined
    }
  }

  const branches = unwrappedBranchEdits(edits, selected)
  const complete = [...edits, ...branches]
  const unwrapped = applyGuardEdits(withoutSharedGuards, complete)

  return unwrapped === undefined
    ? difference
    : erasedModuleDifference(before, unwrapped)
}

function applyGuardEdits(
  after: string,
  edits: readonly GuardEdit[],
): string | undefined {
  const sorted = edits.toSorted((first, second) => second.start - first.start)
  let result = after
  let nextStart = after.length
  for (const edit of sorted) {
    const { start, end: stop, text } = edit
    if (stop > nextStart) {
      return undefined
    }

    const prefix = result.slice(0, start)
    const suffix = result.slice(stop)
    result = prefix + text + suffix
    nextStart = start
  }

  return result
}
