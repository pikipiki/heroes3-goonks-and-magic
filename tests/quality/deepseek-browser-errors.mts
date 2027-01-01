import typescript from 'typescript'

import type { Node } from 'typescript'

const BROWSER_TEST = /^work\/browser-tests\/[a-z\d-]+\.mts$/u
const COLLECTORS = new Map([
  ['errors', 'pageerror'],
  ['rejects', 'pageerror'],
  ['consoleErrors', 'console'],
  ['navigations', 'framenavigated'],
  ['requestFailures', 'requestfailed'],
])
const MESSAGE = 'string'
const STACK = 'string | undefined'
const CONSOLE_RECORD =
  "{ output: string; location: ReturnType<import('playwright-core').ConsoleMessage['location']> }"

export function collectorDiagnostic(message: string): boolean {
  const match = /^TS(?:7034|7005): Variable '(\w+)' implicitly has /u.exec(
    message,
  )
  const collector = match?.[1]

  return collector !== undefined && COLLECTORS.has(collector)
}

function pushedType(argument: Node, collector: string): string | undefined {
  const text = argument.getText()
  if (collector === 'requestFailures') {
    return text === '[url.pathname, request.failure()?.errorText]'
      ? '[string, string | undefined]'
      : undefined
  }

  if (collector === 'navigations') {
    return text === 'frame.url()' ? MESSAGE : undefined
  }

  if (collector === 'consoleErrors') {
    return /^message\.text\(\)\.slice\(0,\s*\d+\)$/u.test(text)
      ? MESSAGE
      : undefined
  }

  if (typescript.isStringLiteral(argument)) {
    return MESSAGE
  }

  if (typescript.isPropertyAccessExpression(argument)) {
    if (argument.name.text === 'stack') {
      return STACK
    }

    return argument.name.text === 'message' ? MESSAGE : undefined
  }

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
  if (!BROWSER_TEST.test(target)) {
    return source
  }

  let draft = source
  for (const [collector, event] of COLLECTORS) {
    if (source.includes(event) && source.includes(collector + '.push')) {
      draft = annotateCollector(draft, target, collector)
    }
  }

  return draft
}

function annotateCollector(
  source: string,
  target: string,
  collector: string,
): string {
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
      node.name.getText() === collector
    ) {
      if (!node.type && node.initializer?.getText() === '[]') {
        positions.push(node.name.end)
      }
    }

    if (
      typescript.isCallExpression(node) &&
      node.expression.getText() === collector + '.push'
    ) {
      for (const argument of node.arguments) {
        variants.add(pushedType(argument, collector))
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
