import { parse } from '@babel/parser'

const FORMATTING_KEYS = new Set([
  'start',
  'end',
  'loc',
  'extra',
  'leadingComments',
  'trailingComments',
  'innerComments',
])

function isAstNode(value: unknown): value is { readonly type: unknown } {
  const hasProperties = typeof value === 'object' && value !== null

  return hasProperties && 'type' in value
}

function normalizeGrouping(value: unknown): unknown {
  if (!isAstNode(value) || value.type !== 'ParenthesizedExpression') {
    return value
  }

  if (!('expression' in value) || !isAstNode(value.expression)) {
    return value
  }

  const expression = value.expression
  const keepEvaluation =
    expression.type === 'BinaryExpression' ||
    expression.type === 'LogicalExpression' ||
    expression.type === 'AssignmentExpression' ||
    expression.type === 'ConditionalExpression' ||
    expression.type === 'AwaitExpression' ||
    expression.type === 'ArrayExpression' ||
    expression.type === 'JSXElement' ||
    expression.type === 'JSXFragment'

  return keepEvaluation ? expression : value
}

const JSX_INDENTATION = /^[\t\r\n ]*[\r\n][\t\r\n ]*$/u

function renderedJsxChild(child: unknown): boolean {
  const jsxText = isAstNode(child) && child.type === 'JSXText'
  if (!jsxText || !('value' in child)) {
    return true
  }

  return typeof child.value !== 'string' || !JSX_INDENTATION.test(child.value)
}

export function executableTree(normalized: string): string {
  const parsed = parse(normalized, {
    sourceType: 'module',
    plugins: ['jsx'],
    createParenthesizedExpressions: true,
  })
  const { program, comments } = parsed

  return JSON.stringify({ program, comments }, (property, value: unknown) => {
    if (FORMATTING_KEYS.has(property)) {
      return undefined
    }

    if (property === 'children' && Array.isArray(value)) {
      const children: readonly unknown[] = value

      return children.filter(renderedJsxChild)
    }

    return normalizeGrouping(value)
  })
}
