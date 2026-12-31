import typescript from 'typescript'

import { importedNodeAssert } from './migration-guard-imports.mts'

import type { IfStatement, Node } from 'typescript'

const RELOAD_TEST = 'work/browser-tests/offline-game-native-e2e.mts'
const OBSERVATION_COUNT = 4

function standaloneRetry(
  block: typescript.Block,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const callback = block.parent
  if (!typescript.isArrowFunction(callback)) {
    return false
  }

  const check = callback.parent
  const expectation =
    typescript.isCallExpression(check) &&
    check.expression.getText() === 'expect'
  if (!expectation || check.arguments[0] !== callback) {
    return false
  }

  const matcher = check.parent
  if (
    !typescript.isPropertyAccessExpression(matcher) ||
    matcher.name.text !== 'toPass'
  ) {
    return false
  }

  const retry = matcher.parent
  if (!typescript.isCallExpression(retry) || retry.expression !== matcher) {
    return false
  }

  const pending = retry.parent
  const awaited =
    typescript.isAwaitExpression(pending) &&
    typescript.isExpressionStatement(pending.parent)

  return awaited && !insideAssertion(pending)
}

export function checksReloadResponse(
  guard: IfStatement,
  target: string,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const block = guard.parent
  if (target !== RELOAD_TEST || !typescript.isBlock(block)) {
    return false
  }

  const [reload, ready, check, observation] = block.statements
  const sequence =
    check === guard && block.statements.length === OBSERVATION_COUNT
  const standalone =
    observation && typescript.isExpressionStatement(observation)
  if (!sequence || !standalone) {
    return false
  }

  const assertion = observation.expression
  if (
    !typescript.isCallExpression(assertion) ||
    assertion.expression.getText() !== 'assert'
  ) {
    return false
  }

  const result = assertion.arguments[0]
  const local = reload?.getText() === 'const response = await page.reload()'
  const visible = ready?.getText() === 'await menu(page).waitFor()'
  const nullable = guard.expression.getText() === 'response === null'
  const observed = result?.getText() === 'response.fromServiceWorker()'
  const preservesRead = local && visible && nullable && observed
  const trusted = importedNodeAssert(guard.getSourceFile())

  return preservesRead && trusted && standaloneRetry(block, insideAssertion)
}
