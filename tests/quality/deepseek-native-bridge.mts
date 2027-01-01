import typescript from 'typescript'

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
