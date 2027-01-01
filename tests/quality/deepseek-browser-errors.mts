import typescript from 'typescript'

import type { Node } from 'typescript'

const BROWSER_TEST = /^work\/browser-tests\/[a-z\d-]+\.mts$/u
const MESSAGE = 'string'
const STACK = 'string | undefined'
const CONSOLE_RECORD =
  "{ output: string; location: ReturnType<import('playwright-core').ConsoleMessage['location']> }"

function pushedType(argument: Node): string | undefined {
  if (typescript.isStringLiteral(argument)) {
    return MESSAGE
  }

  if (typescript.isPropertyAccessExpression(argument)) {
    if (argument.name.text === 'stack') {
      return STACK
    }

    return argument.name.text === 'message' ? MESSAGE : undefined
  }

  const text = argument.getText()
  if (/^\w+\.text\(\)$/u.test(text)) {
    return MESSAGE
  }

  if (/^(\w+)\.stack\s*\?\?\s*\1\.message$/u.test(text)) {
    return MESSAGE
  }

  if (/^\{\s*output,\s*location\s*\}$/u.test(text)) {
    return CONSOLE_RECORD
  }

  return undefined
}

export function browserErrorDraft(source: string, target: string): string {
  if (!BROWSER_TEST.test(target) || !source.includes('pageerror')) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const positions: number[] = []
  const variants = new Set<string | undefined>()

  function visit(node: Node): void {
    if (
      typescript.isVariableDeclaration(node) &&
      node.name.getText() === 'errors'
    ) {
      if (!node.type && node.initializer?.getText() === '[]') {
        positions.push(node.name.end)
      }
    }

    if (
      typescript.isCallExpression(node) &&
      node.expression.getText() === 'errors.push'
    ) {
      for (const argument of node.arguments) {
        variants.add(pushedType(argument))
      }
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)

  const [offset] = positions
  if (positions.length !== 1 || offset === undefined) {
    return source
  }

  if (!variants.size || variants.has(undefined)) {
    return source
  }

  if (variants.has(STACK)) {
    variants.delete(MESSAGE)
  }

  const element = [...variants].join(' | ')
  const annotation =
    element === MESSAGE ? ': string[]' : ': Array<' + element + '>'

  return source.slice(0, offset) + annotation + source.slice(offset)
}
