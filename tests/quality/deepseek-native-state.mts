import typescript from 'typescript'
import { FOUR_LOTS } from './deepseek-browser-parameters.mts'
import { guardedStateReturn } from './deepseek-native-waits.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

import type { Expression, Node, SourceFile } from 'typescript'

const STATE = 'goonkMobileState'
const NATIVE = /^work\/browser-tests\/[a-z\d-]+-native-e2e\.mts$/u
export const WOG_CASE = /^work\/browser-tests\/wog-[a-z\d-]+-cases\.mts$/u
const CALLBACK =
  /^(?:wait|(?:page|activePage|p)\.(?:evaluate|waitForFunction))$/u

function readsStateFirst(expression: Expression): boolean {
  if (typescript.isParenthesizedExpression(expression)) {
    return readsStateFirst(expression.expression)
  }

  if (typescript.isConditionalExpression(expression)) {
    return readsStateFirst(expression.condition)
  }

  if (typescript.isCallExpression(expression)) {
    return readsStateFirst(expression.expression)
  }

  if (typescript.isObjectLiteralExpression(expression)) {
    const [first] = expression.properties
    if (!first || !typescript.isPropertyAssignment(first)) {
      return false
    }

    if (typescript.isComputedPropertyName(first.name)) {
      return false
    }

    return readsStateFirst(first.initializer)
  }

  if (typescript.isBinaryExpression(expression)) {
    return readsStateFirst(expression.left)
  }

  if (typescript.isPrefixUnaryExpression(expression)) {
    return readsStateFirst(expression.operand)
  }

  const access =
    typescript.isPropertyAccessExpression(expression) ||
    typescript.isElementAccessExpression(expression)
  if (!access) {
    return false
  }

  const owner = expression.expression
  if (typescript.isIdentifier(owner)) {
    return owner.text === STATE && !expression.questionDotToken
  }

  return readsStateFirst(owner)
}

function callbackBody(node: Node): Expression | undefined {
  if (!typescript.isArrowFunction(node) || typescript.isBlock(node.body)) {
    return undefined
  }

  const parent = node.parent
  if (!typescript.isCallExpression(parent) || parent.arguments[0] !== node) {
    return undefined
  }

  if (!CALLBACK.test(parent.expression.getText())) {
    return undefined
  }

  return readsStateFirst(node.body) ? node.body : undefined
}

export function nativeDraft(
  tree: SourceFile,
  target: string,
  original = tree.text,
): string {
  const scenario = FOUR_LOTS.test(target) || WOG_CASE.test(target)
  if (!NATIVE.test(target) && !scenario) {
    return tree.text
  }

  const bodies: Expression[] = []

  function visit(node: Node): void {
    const body = callbackBody(node)
    if (body) {
      bodies.push(body)

      return
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  let draft = tree.text
  for (const body of bodies.reverse()) {
    const opening = draft.slice(0, body.getStart())
    const closing = draft.slice(body.getEnd())
    const candidate = opening + guardedStateReturn(body.getText()) + closing
    if (!guardedMigrationDifference(original, candidate, target)) {
      draft = candidate
    }
  }

  return draft
}
