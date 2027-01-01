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

  const subject = method === 'Module.FS.writeFile' ? 'Module.FS' : method
  const condition = 'Module === undefined || ' + subject + ' === undefined'

  return 'if (' + condition + ") { throw new Error('Missing " + subject + "') }"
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
