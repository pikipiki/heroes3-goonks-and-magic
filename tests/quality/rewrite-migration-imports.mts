import { dirname, relative, resolve, sep } from 'node:path'

import typescript from 'typescript'

import type {
  Expression,
  Identifier,
  Node,
  SourceFile,
  StringLiteral,
  TypeChecker,
} from 'typescript'

interface Replacement {
  readonly start: number
  readonly finish: number
  readonly successor: string
  readonly predecessor: string
}

const MOCK_CHECKERS = new WeakMap<SourceFile, TypeChecker>()
const MOCK_OPTIONS = { allowJs: true, noLib: true, noResolve: true, types: [] }

function importedMockBinding(
  identifier: Identifier,
  source: SourceFile,
): boolean {
  let checker = MOCK_CHECKERS.get(source)
  if (checker === undefined) {
    const host = typescript.createCompilerHost(MOCK_OPTIONS)
    host.getSourceFile = (filename) =>
      filename === source.fileName ? source : undefined
    checker = typescript
      .createProgram([source.fileName], MOCK_OPTIONS, host)
      .getTypeChecker()
    MOCK_CHECKERS.set(source, checker)
  }

  const binding = checker.getSymbolAtLocation(identifier)

  return binding?.declarations?.some(typescript.isImportSpecifier) === true
}

export function vitestFixtureSpecifier(
  node: Node,
  source: SourceFile,
): Expression | undefined {
  if (
    !typescript.isCallExpression(node) ||
    !typescript.isExpressionStatement(node.parent)
  ) {
    return undefined
  }

  if (!typescript.isPropertyAccessExpression(node.expression)) {
    return undefined
  }

  const { expression, name } = node.expression
  const deferredMock = name.text === 'doMock' || name.text === 'doUnmock'
  const hoistedMock = name.text === 'mock' || name.text === 'unmock'
  const topLevelMock = hoistedMock && node.parent.parent === source
  const isSupportedMock = deferredMock || topLevelMock

  if (!isSupportedMock || !typescript.isIdentifier(expression)) {
    return undefined
  }

  const imported = source.statements.some((statement) => {
    if (
      !typescript.isImportDeclaration(statement) ||
      !typescript.isStringLiteral(statement.moduleSpecifier)
    ) {
      return false
    }

    const named = statement.importClause?.namedBindings
    const hasNamedImports = named && typescript.isNamedImports(named)

    if (statement.moduleSpecifier.text !== 'vitest' || !hasNamedImports) {
      return false
    }

    return named.elements.some(
      ({ name, propertyName }) =>
        (propertyName ?? name).text === 'vi' && name.text === expression.text,
    )
  })

  if (!imported) {
    return undefined
  }

  if (deferredMock && !importedMockBinding(expression, source)) {
    return undefined
  }

  return node.arguments[0]
}

function importedPath(node: Node, source: SourceFile): Expression | undefined {
  if (
    typescript.isImportDeclaration(node) ||
    typescript.isExportDeclaration(node)
  ) {
    return node.moduleSpecifier
  }

  const dynamicImport =
    typescript.isCallExpression(node) &&
    node.expression.kind === typescript.SyntaxKind.ImportKeyword
  if (dynamicImport) {
    return node.arguments[0]
  }

  return vitestFixtureSpecifier(node, source)
}

function replacement(
  literal: StringLiteral,
  file: SourceFile,
  moves: ReadonlyMap<string, string>,
): Replacement | undefined {
  const predecessor = literal.text
  if (!predecessor.startsWith('./') && !predecessor.startsWith('../')) {
    return undefined
  }

  const folder = dirname(file.fileName)
  const original = resolve(folder, predecessor)
  const target = moves.get(original)
  if (!target) {
    return undefined
  }

  const resolved = relative(folder, target).split(sep).join('/')
  const successor = resolved.startsWith('../') ? resolved : './' + resolved
  const start = literal.getStart(file) + 1
  const finish = literal.getEnd() - 1

  return { start, finish, successor, predecessor }
}

export function rewriteMigrationImports(
  filename: string,
  source: string,
  moves: ReadonlyMap<string, string>,
): { text: string; approvals: ReadonlyMap<string, string> } {
  const file = typescript.createSourceFile(
    filename,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const occurrences: Replacement[] = []

  function collect(node: Node): void {
    const path = importedPath(node, file)
    if (path && typescript.isStringLiteral(path)) {
      const edit = replacement(path, file, moves)
      if (edit) {
        occurrences.push(edit)
      }
    }

    typescript.forEachChild(node, collect)
  }

  typescript.forEachChild(file, collect)
  occurrences.sort((first, second) => second.start - first.start)
  const approvals = new Map<string, string>()
  let text = source
  for (const { start, finish, successor, predecessor } of occurrences) {
    const quote = source[start - 1]
    const includesQuote = quote && successor.includes(quote)
    if (successor.includes('\\') || includesQuote) {
      throw new Error(
        'Unsupported characters in a migrated import path: ' + successor,
      )
    }

    approvals.set(successor, predecessor)
    text = text.slice(0, start) + successor + text.slice(finish)
  }

  return { text, approvals }
}
