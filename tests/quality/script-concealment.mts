import { required } from '../../src/browser/required-value.mts'
import typescript from 'typescript'
import {
  concealments,
  conceals,
  possibleValues,
  recordVariable,
} from './dom-concealment.mts'

import type { BinaryExpression, Node, SourceFile } from 'typescript'
import type {
  ConcealmentFinding,
  KnownVariables,
  StyleVariables,
} from './concealment.types.mts'
import type {
  ScriptStyle,
  VisitStyle,
  VisitText,
} from './script-concealment.types.mts'

const { SyntaxKind } = typescript
const plainNumbers = new Set(['opacity', 'scale'])

function nameOf(node: Node): string {
  if (typescript.isComputedPropertyName(node)) {
    return nameOf(node.expression)
  }

  const text = 'text' in node ? node.text : undefined

  return typeof text === 'string' ? text : ''
}

const toProperty: (name: string) => string = (name) =>
  name.startsWith('--')
    ? name
    : name
        .replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)
        .replace(/^-?webkit-/u, '')

function literalValues(node: Node, property: string): string[] {
  if (typescript.isParenthesizedExpression(node))
    return literalValues(node.expression, property)

  if (typescript.isConditionalExpression(node))
    return [node.whenTrue, node.whenFalse].flatMap((branch) =>
      literalValues(branch, property),
    )

  if (typescript.isStringLiteralLike(node))
    return [node.text.trim().toLowerCase()]

  const text = node.getText()
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/u.test(text)) return []

  return [
    plainNumbers.has(property) || Number(text) === 0 || property[0] === '-'
      ? text
      : `${text}px`,
  ]
}

const isStyle: (node: Node) => boolean = (node) =>
  (typescript.isPropertyAccessExpression(node) && node.name.text === 'style') ||
  (typescript.isIdentifier(node) && node.text === 'style')

function assignedStyle({
  left,
  right,
  operatorToken,
}: BinaryExpression): ScriptStyle | null {
  if (operatorToken.kind !== SyntaxKind.EqualsToken) return null

  if (typescript.isPropertyAccessExpression(left) && isStyle(left.expression))
    return { name: left.name.text, value: right }

  if (typescript.isElementAccessExpression(left) && isStyle(left.expression))
    return { name: nameOf(left.argumentExpression), value: right }

  return null
}

function styleOf(node: Node): ScriptStyle | null {
  if (typescript.isPropertyAssignment(node))
    return { name: nameOf(node.name), value: node.initializer }

  if (typescript.isBinaryExpression(node)) return assignedStyle(node)

  const isSetter =
    typescript.isCallExpression(node) &&
    typescript.isPropertyAccessExpression(node.expression) &&
    node.expression.name.text === 'setProperty' &&
    node.arguments.length > 1

  return isSetter
    ? {
        name: nameOf(required(node.arguments[0], 'property')),
        value: required(node.arguments[1], 'value'),
      }
    : null
}

function scopeOf(node: Node): string {
  const names: string[] = []
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (typescript.isPropertyAssignment(parent)) names.push(nameOf(parent.name))
    else if (
      typescript.isVariableDeclaration(parent) ||
      typescript.isFunctionDeclaration(parent)
    )
      names.push(parent.name?.getText() ?? 'default')
  }

  return names.reverse().join(' › ') || 'module'
}

function parseScript(source: string, file: string): SourceFile {
  return typescript.createSourceFile(
    file,
    source,
    typescript.ScriptTarget.Latest,
    true,
    /\.[cm]?ts$/u.test(file)
      ? typescript.ScriptKind.TS
      : typescript.ScriptKind.TSX,
  )
}

function markupOf(node: Node): string {
  if (typescript.isStringLiteralLike(node)) return node.text

  if (!typescript.isTemplateExpression(node)) return ''

  return node.templateSpans.reduce(
    (text, span) => `${text}var(--dynamic)${span.literal.text}`,
    node.head.text,
  )
}

function visitStyles(
  tree: SourceFile,
  onStyle: VisitStyle,
  onText: VisitText,
): void {
  const visit: (node: Node) => void = (node) => {
    const style = styleOf(node)
    if (style?.name) {
      const property = toProperty(style.name)
      onStyle(node, property, literalValues(style.value, property))
    }

    const text = markupOf(node)
    if (text) onText(node, text)

    typescript.forEachChild(node, visit)
  }

  visit(tree)
}

export function collectScriptVariables(
  source: string,
  file: string,
  variables: StyleVariables,
): StyleVariables {
  visitStyles(
    parseScript(source, file),
    (node, property, values) => {
      if (property.startsWith('--'))
        for (const value of values) recordVariable(variables, property, value)
    },
    () => {},
  )

  return variables
}

export function scriptConcealments(
  source: string,
  file: string,
  variables: KnownVariables = new Map<string, Set<string>>(),
): ConcealmentFinding[] {
  const tree = parseScript(source, file)
  const findings: ConcealmentFinding[] = []

  const report: (node: Node, declaration: string) => number = (
    node,
    declaration,
  ) =>
    findings.push({
      file,
      scope: scopeOf(node),
      declaration,
      line: tree.getLineAndCharacterOfPosition(node.getStart()).line + 1,
    })

  visitStyles(
    tree,
    (node, property, values) => {
      const hidden = values.find((value) =>
        possibleValues(value, variables).some((candidate) =>
          conceals(property, candidate),
        ),
      )
      if (hidden !== undefined) report(node, `${property}: ${hidden}`)
    },
    (node, text) => {
      for (const [, , css] of text.matchAll(/\bstyle=(["'])(.*?)\1/gsu))
        for (const { declaration } of concealments(
          `a{${css}}`,
          file,
          variables,
        ))
          report(node, declaration)
    },
  )

  return findings
}
