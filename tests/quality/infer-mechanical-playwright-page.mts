import typescript from 'typescript'

import type { Node, ParameterDeclaration } from 'typescript'

const BROWSER_TEST_PATH = /(?:^|[/\\])work[/\\]browser-tests[/\\]/u
const PAGE_METHODS = new Set([
  'evaluate',
  'getByLabel',
  'getByPlaceholder',
  'getByRole',
  'getByTestId',
  'getByText',
  'goto',
  'locator',
  'route',
  'routeFromHAR',
  'screenshot',
  'waitForEvent',
  'waitForFunction',
  'waitForLoadState',
  'waitForResponse',
  'waitForURL',
  'workers',
])
const PAGE_TYPE = ': import("playwright-core").Page'

function usesPageMethod(node: Node): true | undefined {
  if (
    typescript.isCallExpression(node) &&
    typescript.isPropertyAccessExpression(node.expression)
  ) {
    const { expression, name } = node.expression
    const readsPage =
      typescript.isIdentifier(expression) && expression.text === 'page'
    if (readsPage && PAGE_METHODS.has(name.text)) {
      return true
    }
  }

  if (typescript.isFunctionLike(node)) {
    return undefined
  }

  return typescript.forEachChild(node, usesPageMethod)
}

function pageParameter(parameter: ParameterDeclaration): number | undefined {
  const { dotDotDotToken, name, parent, questionToken, type } = parameter
  const canAnnotate = type === undefined && dotDotDotToken === undefined
  if (!canAnnotate || !typescript.isIdentifier(name)) {
    return undefined
  }

  if (name.text !== 'page' || !typescript.isFunctionDeclaration(parent)) {
    return undefined
  }

  const { body } = parent
  if (body && usesPageMethod(body)) {
    const tail = questionToken ?? name

    return tail.getEnd()
  }

  return undefined
}

export function inferBrowserPageParameters(
  filename: string,
  contents: string,
): string {
  if (!BROWSER_TEST_PATH.test(filename)) {
    return contents
  }

  const source = typescript.createSourceFile(
    filename,
    contents,
    typescript.ScriptTarget.Latest,
    true,
  )
  const offsets: number[] = []

  function collect(node: Node): void {
    if (typescript.isParameter(node)) {
      const offset = pageParameter(node)
      if (offset !== undefined) {
        offsets.push(offset)
      }
    }

    typescript.forEachChild(node, collect)
  }

  collect(source)
  let annotated = contents
  for (const offset of offsets.reverse()) {
    annotated = annotated.slice(0, offset) + PAGE_TYPE + annotated.slice(offset)
  }

  return annotated
}
