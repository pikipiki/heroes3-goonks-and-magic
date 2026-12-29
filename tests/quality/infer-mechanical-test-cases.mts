import typescript from 'typescript'

import type { ArrayLiteralExpression, Expression, SourceFile } from 'typescript'

const MAX_LITERAL_CASES = 12
const VITEST_TEST_NAMES = new Set(['it', 'test'])

function vitestTestNames(source: SourceFile): Set<string> {
  const names = new Set<string>()
  for (const statement of source.statements) {
    if (!typescript.isImportDeclaration(statement)) {
      continue
    }

    const { importClause, moduleSpecifier } = statement
    if (
      !typescript.isStringLiteral(moduleSpecifier) ||
      moduleSpecifier.text !== 'vitest'
    ) {
      continue
    }

    const bindings = importClause?.namedBindings
    if (bindings && typescript.isNamedImports(bindings)) {
      for (const { name, propertyName } of bindings.elements) {
        if (VITEST_TEST_NAMES.has((propertyName ?? name).text)) {
          names.add(name.text)
        }
      }
    }
  }

  return names
}

function literalCase(
  value: Expression,
  source: SourceFile,
): string | undefined {
  if (typescript.isStringLiteral(value)) {
    return JSON.stringify(value.text)
  }

  const boolean =
    value.kind === typescript.SyntaxKind.TrueKeyword ||
    value.kind === typescript.SyntaxKind.FalseKeyword
  const scalar = boolean || typescript.isNumericLiteral(value)

  return scalar ? value.getText(source) : undefined
}

function caseUnion(
  values: readonly Expression[],
  source: SourceFile,
): string | undefined {
  const options = new Set<string>()
  for (const value of values) {
    const literal = literalCase(value, source)
    if (literal === undefined) {
      return undefined
    }

    options.add(literal)
  }

  return [...options].join(' | ')
}

function caseType(
  cases: ArrayLiteralExpression,
  source: SourceFile,
): string | undefined {
  const { elements } = cases
  if (elements.length === 0 || elements.length > MAX_LITERAL_CASES) {
    return undefined
  }

  const rows = elements.filter(typescript.isArrayLiteralExpression)
  const [firstRow] = rows
  if (firstRow === undefined) {
    return caseUnion(elements, source)
  }

  const width = firstRow.elements.length
  if (rows.length !== elements.length || width === 0) {
    return undefined
  }

  if (rows.some(({ elements: fields }) => fields.length !== width)) {
    return undefined
  }

  const columns = new Map<number, Set<string>>()
  for (const testRow of rows) {
    for (const [column, value] of testRow.elements.entries()) {
      const literal = literalCase(value, source)
      if (literal === undefined) {
        return undefined
      }

      const options = columns.get(column) ?? new Set<string>()
      options.add(literal)
      columns.set(column, options)
    }
  }

  const types = [...columns.values()].map((options) => [...options].join(' | '))

  return `[${types.join(', ')}]`
}

export function inferVitestCaseTypes(source: SourceFile): string {
  const names = vitestTestNames(source)
  if (names.size === 0) {
    return source.text
  }

  let candidate = source.text
  for (const statement of [...source.statements].reverse()) {
    if (
      !typescript.isExpressionStatement(statement) ||
      !typescript.isCallExpression(statement.expression)
    ) {
      continue
    }

    const each = statement.expression.expression
    if (
      !typescript.isCallExpression(each) ||
      each.typeArguments !== undefined
    ) {
      continue
    }

    const method = each.expression
    if (
      !typescript.isPropertyAccessExpression(method) ||
      method.name.text !== 'each'
    ) {
      continue
    }

    const test = method.expression
    const [cases] = each.arguments
    if (!typescript.isIdentifier(test) || !names.has(test.text)) {
      continue
    }

    if (cases === undefined || !typescript.isArrayLiteralExpression(cases)) {
      continue
    }

    const type = caseType(cases, source)
    if (type !== undefined) {
      const finish = method.getEnd()
      candidate =
        candidate.slice(0, finish) + `<${type}>` + candidate.slice(finish)
    }
  }

  return candidate
}
