import typescript from 'typescript'

import { COMMAND_IMPORT, paddedCommand } from './migration-browser-guards.mts'

import type { Node } from 'typescript'

const NATIVE_TEST = /^work\/browser-tests\/[a-z\d-]+-native-e2e\.mts$/u
const EVALUATE = /^(?:page|activePage|p)\.evaluate$/u
const BRIDGES = new Set([
  'Module._vcmiMobileCommand',
  'Module._vcmiMobilePointer',
  'Module.FS.writeFile',
])

function bridgeGuard(node: Node): string | undefined {
  if (
    !typescript.isArrowFunction(node) ||
    !typescript.isCallExpression(node.body)
  ) {
    return undefined
  }

  const caller = node.parent
  if (!typescript.isCallExpression(caller) || caller.arguments[0] !== node) {
    return undefined
  }

  const method = node.body.expression.getText()
  if (!EVALUATE.test(caller.expression.getText()) || !BRIDGES.has(method)) {
    return undefined
  }

  if (
    node.body.questionDotToken ||
    node.parameters.some((parameter) => parameter.name.getText() === 'Module')
  ) {
    return undefined
  }

  const access = 'Module === undefined || ' + method + ' === undefined'
  if (method === 'Module.FS.writeFile') {
    return "if (Module === undefined || Module.FS === undefined) { throw new Error('Missing Module.FS') } if (Module.FS.writeFile === undefined) { throw new Error('Missing Module.FS.writeFile') }"
  }

  return 'if (' + access + ") { throw new Error('Missing " + method + "') }"
}

export function nativeBridgeDraft(source: string, target: string): string {
  if (!NATIVE_TEST.test(target)) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const replacements = new Map<Node, string>()

  function visit(node: Node): void {
    const guard = bridgeGuard(node)
    if (guard && typescript.isArrowFunction(node)) {
      replacements.set(node.body, guard)

      return
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  let draft = source
  for (const [body, guard] of [...replacements].reverse()) {
    const prefix = draft.slice(0, body.getStart())
    const suffix = draft.slice(body.end)
    const replacement = '{ ' + guard + ' return ' + body.getText() + ' }'

    draft = prefix + replacement + suffix
  }

  return draft
}

function commandParameter(node: Node): number | undefined {
  if (!typescript.isArrowFunction(node) || node.parameters.length !== 1) {
    return undefined
  }

  const [rest] = node.parameters
  if (!rest?.dotDotDotToken || rest.type) {
    return undefined
  }

  if (!typescript.isIdentifier(rest.name)) {
    return undefined
  }

  const body = node.body
  if (
    !typescript.isCallExpression(body) ||
    !EVALUATE.test(body.expression.getText())
  ) {
    return undefined
  }

  const [callback, payload] = body.arguments
  if (!callback || !payload) {
    return undefined
  }

  if (!typescript.isArrowFunction(callback)) {
    return undefined
  }

  const direct = payload.getText() === rest.name.text
  const spread =
    typescript.isArrayLiteralExpression(payload) && payload.elements[0]
  const forwarded = spread && spread.getText() === '...' + rest.name.text
  if (!direct && !forwarded) {
    return undefined
  }

  const [values] = callback.parameters
  if (!values || !typescript.isIdentifier(values.name)) {
    return undefined
  }

  const command = 'Module._vcmiMobileCommand(...' + values.name.text + ')'
  if (callback.body.getText() === command) {
    return rest.name.end
  }

  return undefined
}

export function nativeCommandDraft(source: string, target: string): string {
  if (!NATIVE_TEST.test(target)) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const offsets: number[] = []

  function visit(node: Node): void {
    const offset = commandParameter(node)
    if (offset !== undefined) {
      offsets.push(offset)
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  let draft = source
  for (const offset of offsets.reverse()) {
    draft = draft.slice(0, offset) + ': number[]' + draft.slice(offset)
  }

  return draft
}

const BRIDGE_ERRORS = new Set([
  "TS18048: 'Module' is possibly 'undefined'.",
  "TS18048: 'Module.FS' is possibly 'undefined'.",
  "TS2722: Cannot invoke an object which is possibly 'undefined'.",
])

const SPREAD_ERROR =
  'TS2556: A spread argument must either have a tuple type or be passed to a rest parameter.'

export function bridgeDiagnostic(
  message: string,
  stage: 'bridge' | 'payload' | 'viewport' | 'command',
): boolean {
  if (stage === 'command') {
    return message.startsWith('TS7019: Rest parameter ')
  }

  if (stage === 'viewport') {
    return VIEW_ERRORS.has(message)
  }

  return stage === 'bridge'
    ? BRIDGE_ERRORS.has(message)
    : message === SPREAD_ERROR
}

export function nativePayloadDraft(source: string, target: string): string {
  if (!NATIVE_TEST.test(target) || /\brequireCommand\b/u.test(source)) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const payloads: Node[] = []

  function visit(node: Node): void {
    if (paddedCommand(node, node)) {
      payloads.push(node)
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  if (!payloads.length || source.startsWith('#!')) {
    return source
  }

  let draft = source
  for (const payload of payloads.reverse()) {
    const start = payload.getStart()
    const typed = payload.getText().replace('Array(', 'Array<number>(')
    draft =
      draft.slice(0, start) +
      'requireCommand(' +
      typed +
      ')' +
      draft.slice(payload.end)
  }

  return COMMAND_IMPORT + '\n' + draft
}

const VIEW_ERRORS = new Set([
  "TS18048: 'goonkMobileState' is possibly 'undefined'.",
  "TS18049: 'goonkMobileState.mapOverview' is possibly 'null' or 'undefined'.",
  "TS18048: 'view' is possibly 'undefined'.",
  "TS18048: 'viewport' is possibly 'undefined'.",
  "TS18048: 'v' is possibly 'undefined'.",
])
const MAP_READ =
  /^const (view|viewport|v)\s*=\s*goonkMobileState\.mapOverview\.view;?$/u
const FIRST_COORDINATE =
  /^(?:return\s*\{\s*x:\s*(?:Math\.round\()?|Module\._vcmiMobilePointer\()(view|viewport|v)\.x\s*\+/u
const REQUIRE_MAP =
  "if (goonkMobileState === undefined) { throw new Error('Missing goonkMobileState') } if (goonkMobileState.mapOverview === undefined || goonkMobileState.mapOverview === null) { throw new Error('Missing map overview') } "

function viewportRead(
  node: Node,
): readonly [typescript.Statement, string] | undefined {
  if (!typescript.isArrowFunction(node) || !typescript.isBlock(node.body)) {
    return undefined
  }

  const caller = node.parent
  if (!typescript.isCallExpression(caller) || caller.arguments[0] !== node) {
    return undefined
  }

  if (node.parameters.length || !EVALUATE.test(caller.expression.getText())) {
    return undefined
  }

  const [read, observation] = node.body.statements
  if (!read || !observation) {
    return undefined
  }

  const name = MAP_READ.exec(read.getText())?.[1]
  const coordinate = FIRST_COORDINATE.exec(observation.getText())?.[1]

  if (!name || coordinate !== name) {
    return undefined
  }

  return [read, name]
}

export function nativeViewportDraft(source: string, target: string): string {
  if (
    !NATIVE_TEST.test(target) ||
    !source.includes('goonkMobileState.mapOverview.view')
  ) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const reads = new Map<typescript.Statement, string>()

  function visit(node: Node): void {
    const read = viewportRead(node)
    if (read) {
      reads.set(...read)
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  let draft = source
  for (const [read, name] of [...reads].reverse()) {
    const guard =
      '\nif (' +
      name +
      " === undefined) { throw new Error('Missing viewport') } "
    const prefix = draft.slice(0, read.getStart())
    const suffix = draft.slice(read.end)
    draft = prefix + REQUIRE_MAP + read.getText() + guard + suffix
  }

  return draft
}
