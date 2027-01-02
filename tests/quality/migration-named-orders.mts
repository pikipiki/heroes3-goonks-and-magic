import { createHash } from 'node:crypto'
import typescript from 'typescript'

import { orderCodes } from '../../src/browser/engine/order-codes.mts'

import type { Node, NumericLiteral } from 'typescript'

const BANNER = 'work/browser-tests/henchman-banner-transfer.mts'
const BANNER_DIGEST =
  '40912025b23fe656b23d82770e552f97ab81348ecd114372b577fb330459cb68'
const WOG_CASE = /^work\/browser-tests\/wog-[a-z\d-]+-cases\.mts$/u
const IMPORT =
  "import { orderCodes } from '../../src/browser/engine/order-codes.mts'\n"
const NAMES = new Map<number, string>()
for (const [name, code] of Object.entries(orderCodes)) {
  NAMES.set(code, name)
}

function orderArgument(node: Node): NumericLiteral | undefined {
  if (
    !typescript.isCallExpression(node) ||
    !typescript.isIdentifier(node.expression)
  ) {
    return undefined
  }

  if (node.expression.text !== 'command' || node.questionDotToken) {
    return undefined
  }

  const [code] = node.arguments

  const numeric = code && typescript.isNumericLiteral(code)

  return numeric ? code : undefined
}

export function namedOrderDraft(
  source: string,
  target: string,
  candidate?: string,
): string {
  const unchanged = candidate !== undefined && !candidate.includes('orderCodes')
  const transfer =
    target === BANNER &&
    createHash('sha256').update(source).digest('hex') === BANNER_DIGEST
  const allowed = transfer || WOG_CASE.test(target)
  if (!allowed || unchanged) {
    return source
  }

  if (source.includes('orderCodes') || source.includes('\\u')) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const argumentsFound: NumericLiteral[] = []

  function visit(node: Node): void {
    const argument = orderArgument(node)
    if (argument) {
      argumentsFound.push(argument)
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  let result = source
  for (const argument of argumentsFound.reverse()) {
    const name = NAMES.get(Number(argument.text))
    if (name === undefined) {
      return source
    }

    const prefix = result.slice(0, argument.getStart(tree))
    const suffix = result.slice(argument.end)
    result = prefix + 'orderCodes.' + name + suffix
  }

  return result === source ? source : IMPORT + result
}
