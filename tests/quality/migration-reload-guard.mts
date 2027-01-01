import typescript from 'typescript'

import { sameErasedModule } from './check-erased-module.mts'
import {
  importedNodeAssert,
  trustedNamedImport,
} from './migration-guard-imports.mts'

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

function captureReader(guard: Node): typescript.ArrowFunction | undefined {
  if (!typescript.isCallExpression(guard)) {
    return undefined
  }

  const result = guard.parent
  if (
    !typescript.isElementAccessExpression(result) ||
    typescript.isOptionalChain(result)
  ) {
    return undefined
  }

  const direct =
    result.expression === guard &&
    typescript.isNumericLiteral(result.argumentExpression)
  const callback = result.parent
  if (!direct || !typescript.isArrowFunction(callback)) {
    return undefined
  }

  const [parameter] = callback.parameters
  const [match] = guard.arguments
  if (!match || !typescript.isCallExpression(match)) {
    return undefined
  }

  const [pattern] = match.arguments
  if (!pattern || !typescript.isRegularExpressionLiteral(pattern)) {
    return undefined
  }

  if (!parameter || !typescript.isIdentifier(parameter.name)) {
    return undefined
  }

  const name = parameter.name.getText()
  const lookup = name + '[0].match(' + pattern.getText() + ')'
  const exact = sameErasedModule(lookup, match.getText())
  const plain = '(' + name + ') => ' + result.getText()

  const directCapture = exact && sameErasedModule(plain, callback.getText())

  return directCapture ? callback : undefined
}

export function checksMappedCapture(
  guard: Node,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const callback = captureReader(guard)
  if (!callback || !typescript.isCallExpression(callback.parent)) {
    return false
  }

  const mapping = callback.parent
  const method = mapping.expression
  if (!typescript.isPropertyAccessExpression(method)) {
    return false
  }

  const receiver = method.expression.getText()
  if (!/^[a-zA-Z_$][\w$]*\.log\.mock\.calls$/u.test(receiver)) {
    return false
  }

  const statement = typescript.findAncestor(
    mapping,
    typescript.isExpressionStatement,
  )
  if (!statement || insideAssertion(statement)) {
    return false
  }

  const comparison = statement.expression
  if (!typescript.isCallExpression(comparison)) {
    return false
  }

  const [expected] = comparison.arguments
  if (!expected || !typescript.isArrayLiteralExpression(expected)) {
    return false
  }

  const plain =
    'expect(' +
    receiver +
    '.map(' +
    callback.getText() +
    ')).toEqual(' +
    expected.getText() +
    ')'
  const trusted = trustedNamedImport(guard.getSourceFile(), 'expect', 'vitest')

  return trusted && sameErasedModule(plain, comparison.getText())
}

const FILE_FAILURE = `try {} catch (error) {
  if (typeof error !== 'object') { throw error }
  if (error === null) { throw error }
  if (!('code' in error)) { throw error }
  if (error.code !== 'ENOENT') throw error
  return route.fulfill({ status: 404 })
}`

export function rethrowsFileError(value: typescript.Identifier): boolean {
  const branch = value.parent.parent.parent
  if (!typescript.isIfStatement(branch)) {
    return false
  }

  const body = branch.parent
  if (!typescript.isBlock(body) || !typescript.isCatchClause(body.parent)) {
    return false
  }

  const clause = body.parent.getText()
  const original = 'function respond() { ' + FILE_FAILURE + ' }'
  const proposed = 'function respond() { try {} ' + clause + ' }'

  return sameErasedModule(original, proposed)
}
