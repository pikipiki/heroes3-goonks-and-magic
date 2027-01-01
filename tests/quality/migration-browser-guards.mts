import typescript from 'typescript'

import { PHONE, checksPhonePrice } from './migration-phone-bounds.mts'
import { sameErasedModule } from './check-erased-module.mts'
import { identifiers, trustedNamedImport } from './migration-guard-imports.mts'

import type { Node, SourceFile } from 'typescript'
import type { GuardEdit } from './migration-guard-aliases.types.mts'
import type { RequiredCall } from './migration-required-guard.types.mts'

const LOBBY_SCENARIOS = 'work/browser-tests/lobby-choice-proof-scenarios.mts'
const LOBBY_FIXTURE = 'work/browser-tests/lobby-choice-proof-fixture.mts'
const STAT_CARDS = 'work/browser-tests/stat-cards-e2e.mts'
const LOADING_ARTWORK = 'work/browser-tests/loading-artwork-e2e.mts'
export const GUARDED_BROWSER_FILES: ReadonlySet<string> = new Set([
  LOADING_ARTWORK,
  STAT_CARDS,
  PHONE,
  LOBBY_FIXTURE,
  LOBBY_SCENARIOS,
])
const ARTWORK_READS = new Map([
  ['setup screen', "screenCases.find(([name]) => name === 'setup')"],
  ['red', 'data[index]'],
  ['green', 'data[index + 1]'],
  ['blue', 'data[index + 2]'],
])

const CARD_READS = new Map([
  ['stat cell', 'await cell.boundingBox()'],
  ['card language', 'wording[language]'],
  ['following cell', 'other'],
  ['recruit unit', 'state.recruitUnit'],
  [
    'stock title',
    "await page.getByRole('heading', { level: 2 }).boundingBox()",
  ],
])

function checksPendingReply(call: RequiredCall): boolean {
  const [input, label] = call.arguments
  const pending =
    input.getText() === 'replies.shift()' &&
    label.text === 'pending lobby reply'
  const invocation = call.parent
  if (!pending || !typescript.isCallExpression(invocation)) {
    return false
  }

  const direct = invocation.expression === call && !invocation.questionDotToken
  const [argument] = invocation.arguments
  const sendsState =
    invocation.arguments.length === 1 && argument?.getText() === 'state'

  return direct && sendsState
}

function checksViewportHeight(call: RequiredCall): boolean {
  const [input, label] = call.arguments
  const size =
    input.getText() === 'page.viewportSize()' && label.text === 'lobby viewport'
  const access = call.parent
  if (!size || !typescript.isPropertyAccessExpression(access)) {
    return false
  }

  const height = access.name.text === 'height' && !access.questionDotToken
  const wheel = access.parent
  if (!height || !typescript.isCallExpression(wheel)) {
    return false
  }

  return (
    wheel.expression.getText() === 'page.mouse.wheel' &&
    wheel.arguments[1] === access
  )
}

export function checksBrowserReads(
  target: string,
  calls: readonly RequiredCall[],
  insideAssertion: (node: Node) => boolean,
): boolean {
  if (target === PHONE) {
    return (
      calls.length === 1 &&
      calls.every((call) => checksPhonePrice(call, target, insideAssertion))
    )
  }

  if (target === LOBBY_FIXTURE || target === LOBBY_SCENARIOS) {
    const [guard] = calls
    if (!guard || calls.length !== 1) {
      return false
    }

    const verify =
      target === LOBBY_FIXTURE ? checksPendingReply : checksViewportHeight

    return !insideAssertion(guard) && verify(guard)
  }

  if (target === STAT_CARDS) {
    return calls.every((call) => {
      const [input, label] = call.arguments
      const pixel =
        label.text !== 'setup screen' &&
        ARTWORK_READS.get(label.text) === input.getText()
      const valid = pixel || CARD_READS.get(label.text) === input.getText()

      return valid && !insideAssertion(call)
    })
  }

  if (target !== LOADING_ARTWORK) {
    return false
  }

  return calls.every((call) => {
    const [input, label] = call.arguments

    return (
      !insideAssertion(call) &&
      ARTWORK_READS.get(label.text) === input.getText()
    )
  })
}

const PAYLOAD =
  /^\[\s*\.\.\.(\w+),\s*\.\.\.Array(?:<number>)?\(6\s*-\s*\1\.length\)\.fill\(0\),?\s*\]$/u
const RECEIVER = /^(?:page|activePage|p)\.evaluate$/u
const GUARD = 'requireCommand'
const MODULE = './native-command-payload.mts'
export const COMMAND_IMPORT =
  "import { requireCommand } from './native-command-payload.mts'"

export function paddedCommand(node: Node, call: Node): boolean {
  if (
    !typescript.isArrayLiteralExpression(node) ||
    !PAYLOAD.test(node.getText())
  ) {
    return false
  }

  const evaluation = call.parent
  if (
    !typescript.isCallExpression(evaluation) ||
    evaluation.arguments[1] !== call
  ) {
    return false
  }

  const [handler] = evaluation.arguments
  if (!handler || !typescript.isArrowFunction(handler)) {
    return false
  }

  const [parameter] = handler.parameters
  if (!parameter || !typescript.isIdentifier(parameter.name)) {
    return false
  }

  const name = parameter.name.text
  const expected = 'Module._vcmiMobileCommand(...' + name + ')'
  const body = handler.body
  const last = typescript.isBlock(body) ? body.statements.at(-1) : undefined
  const returnsCommand = last && typescript.isReturnStatement(last)
  const value = returnsCommand ? last.expression : body

  return (
    RECEIVER.test(evaluation.expression.getText()) &&
    value?.getText() === expected
  )
}

export function commandEdits(
  previous: SourceFile,
  proposed: SourceFile,
  target: string,
  insideAssertion: (node: Node) => boolean,
): GuardEdit[] {
  if (!/^work\/browser-tests\/[a-z\d-]+-native-e2e\.mts$/u.test(target)) {
    return []
  }

  if (
    identifiers(previous, GUARD).length ||
    !trustedNamedImport(proposed, GUARD, MODULE)
  ) {
    return []
  }

  const [binding, ...references] = identifiers(proposed, GUARD)
  if (!binding || !references.length) {
    return []
  }

  const declaration = typescript.findAncestor(
    binding,
    typescript.isImportDeclaration,
  )
  if (
    !declaration ||
    !sameErasedModule(COMMAND_IMPORT, declaration.getText())
  ) {
    return []
  }

  const edits: GuardEdit[] = [
    { start: declaration.getStart(), end: declaration.end, text: '' },
  ]
  for (const name of references) {
    const call = name.parent
    if (
      !typescript.isCallExpression(call) ||
      typescript.isOptionalChain(call)
    ) {
      return []
    }

    const [value] = call.arguments
    if (!value || call.arguments.length !== 1) {
      return []
    }

    if (insideAssertion(call) || !paddedCommand(value, call)) {
      return []
    }

    edits.push({ start: call.getStart(), end: call.end, text: value.getText() })
  }

  return edits
}

export const STORY_COMPARISON = 'tests/quality/compare-storybook.mts'
const FILE_TESTS: ReadonlySet<string> = new Set([
  'work/browser-tests/native-resource-amounts-compare.mts',
  'work/browser-tests/resource-rows-compare.mts',
  'work/browser-tests/storage-state-compare.mts',
  'work/browser-tests/weekly-roster-state-compare.mts',
])

export function browserFixtureModule(target: string): string | undefined {
  if (target === STAT_CARDS) {
    return './stat-card-fixture.mts'
  }

  if (target === STORY_COMPARISON) {
    return '../../work/browser-tests/file-response-fixture.mts'
  }

  return FILE_TESTS.has(target) ? './file-response-fixture.mts' : undefined
}

const STORY_RESPONSE =
  'route.fulfill({ path: file, contentType: contentTypes[extname(file)] })'
const FILE_RESPONSE = `route.fulfill({
  contentType: mime[extname(url.pathname)],
  path: findBrowserModuleFile(source, url.pathname.slice(1)),
})`

export function checksBrowserFixture(
  call: RequiredCall,
  target: string,
): boolean {
  if (target === STAT_CARDS) {
    const [input, label] = call.arguments

    return (
      label.text === 'stat card' &&
      input.getText() === 'enlarge(caseState(screen))'
    )
  }

  const [response, label] = call.arguments
  const parent = call.parent
  if (!typescript.isCallExpression(parent) || label.text !== 'file') {
    return false
  }

  const direct = parent.arguments.length === 1 && parent.arguments[0] === call
  const restored = parent.expression.getText() + '(' + response.getText() + ')'

  const expected = target === STORY_COMPARISON ? STORY_RESPONSE : FILE_RESPONSE

  return direct && sameErasedModule(expected, restored)
}

const PRESS_RECORDERS =
  'Object.fromEntries(names.map((name) => [name, record(name)]))'

export function checksPressRecorders(
  target: string,
  call: RequiredCall,
): boolean {
  if (!typescript.isSpreadAssignment(call.parent)) {
    return false
  }

  const schema = call.arguments[1].text
  const mapTest =
    target === 'tests/quality/map-presses.dom.test.mts' &&
    schema === 'mapPresses'
  const battleTest =
    target === 'tests/quality/battle-presses.test.mts' &&
    schema === 'battlePresses'
  const authorized = mapTest || battleTest

  return (
    authorized && sameErasedModule(PRESS_RECORDERS, call.arguments[0].getText())
  )
}
