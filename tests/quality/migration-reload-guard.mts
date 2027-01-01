import typescript from 'typescript'
import {
  checksPhoneBounds,
  checksPhonePrice,
} from './migration-phone-bounds.mts'
import { STORY_COMPARISON } from './migration-browser-guards.mts'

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

function checksReloadResponse(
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

function checksMappedCapture(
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

const STORY_FAILURE = `try {} catch (error) {
  if (error === null || error === undefined) {
    throw new TypeError(\`Cannot read properties of \${error} (reading 'code')\`)
  }
  if (typeof error !== 'object' && typeof error !== 'function') { throw error }
  if (!('code' in error)) { throw error }
  if (error.code !== 'ENOENT') throw error
  await route.fulfill({ status: 404 })
}`

export function rethrowsFileError(
  value: typescript.Expression,
  target: string,
): boolean {
  const branch = value.parent.parent.parent
  if (!typescript.isIfStatement(branch)) {
    return false
  }

  const body = branch.parent
  if (!typescript.isBlock(body) || !typescript.isCatchClause(body.parent)) {
    return false
  }

  const clause = body.parent.getText()
  const failure = target === STORY_COMPARISON ? STORY_FAILURE : FILE_FAILURE
  const original = 'async function respond() { ' + failure + ' }'
  const proposed = 'async function respond() { try {} ' + clause + ' }'

  return sameErasedModule(original, proposed)
}

const ROOM_TEST = 'work/browser-tests/online-room-rail-e2e.mts'
const PLAYWRIGHT = '../../tests/quality/node_modules/playwright/test.mjs'
const ROOM_BOUNDS = `await expect(async () => {
    const [first, second, above, name] = [
      await main.boundingBox(),
      await more.boundingBox(),
      await title.boundingBox(),
      await account.boundingBox(),
    ]
    if (first === null || second === null) { throw new Error('Missing action bounds') }
    for (const box of [first, second])
      expect(Math.round(box.height), place).toBe(48)
    if (viewport.width < viewport.height) return
    if (above === null) { throw new Error('Missing heading bounds') }
    expect(first.y, place).toBeGreaterThanOrEqual(above.y + above.height)
    if (name === null) { throw new Error('Missing account bounds') }
    expect(first.y, place).toBeGreaterThanOrEqual(name.y + name.height)
    expect(second.y, place).toBeGreaterThanOrEqual(first.y + first.height)
  }).toPass({ timeout: 5000 })`

function checksRoomBounds(
  guard: IfStatement,
  target: string,
  insideAssertion: (node: Node) => boolean,
): boolean {
  const block = guard.parent
  if (target !== ROOM_TEST || !typescript.isBlock(block)) {
    return false
  }

  if (!standaloneRetry(block, insideAssertion)) {
    return false
  }

  const statement = typescript.findAncestor(
    block,
    typescript.isExpressionStatement,
  )
  if (
    !statement ||
    !trustedNamedImport(guard.getSourceFile(), 'expect', PLAYWRIGHT)
  ) {
    return false
  }

  return sameErasedModule(ROOM_BOUNDS, statement.getText())
}

export function checksRetryObservation(
  guard: IfStatement,
  target: string,
  insideAssertion: (node: Node) => boolean,
): boolean {
  if (checksPhoneBounds(guard, target, insideAssertion)) {
    return true
  }

  return (
    checksReloadResponse(guard, target, insideAssertion) ||
    checksRoomBounds(guard, target, insideAssertion)
  )
}

const STYLE_TEST = 'tests/quality/generic-cumulative-303.test.mts'
const STYLE_ASSERTIONS = [
  "assert.equal(selectorMayMatch('section.panel', required(dependents.get('first'), 'dependent').tokens), true)",
  "assert.equal(selectorMayMatch('section.missing', required(dependents.get('first'), 'dependent').tokens), false)",
  "assert.equal(required(stylesheetImpact('.panel{color:red}', '/* x */ .panel { color: red; }', dependents), 'stylesheet impact').changedRules, 0)",
  "assert.equal(required(stylesheetImpact('', css, dependents), 'stylesheet impact').impacted.size, 2)",
  "assert.equal(changedItems(beforeItems, [required(beforeItems[2], 'style entry'), required(beforeItems[0], 'style entry'), required(beforeItems[1], 'style entry')]).length, 2)",
  "assert.equal(changedItems(beforeItems, [required(beforeItems[1], 'style entry'), required(beforeItems[2], 'style entry'), required(beforeItems[0], 'style entry')]).length, 2)",
]

export function checksCaptureRead(
  guard: Node,
  target: string,
  insideAssertion: (node: Node) => boolean,
): boolean {
  if (checksPhonePrice(guard, target, insideAssertion)) {
    return true
  }

  if (target !== STYLE_TEST) {
    return checksMappedCapture(guard, insideAssertion)
  }

  const statement = typescript.findAncestor(
    guard,
    typescript.isExpressionStatement,
  )
  if (!statement || insideAssertion(statement)) {
    return false
  }

  const actual = statement.expression.getText()

  return STYLE_ASSERTIONS.some((example) => sameErasedModule(example, actual))
}
