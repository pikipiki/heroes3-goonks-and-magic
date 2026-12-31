import { dirname, relative, resolve, sep } from 'node:path'

import typescript from 'typescript'

import type {
  Expression,
  Identifier,
  Node,
  SourceFile,
  StringLiteral,
  Symbol,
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

function bindingFor(
  identifier: Identifier,
  source: SourceFile,
): Symbol | undefined {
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

  return checker.getSymbolAtLocation(identifier)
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

  const binding = deferredMock ? bindingFor(expression, source) : undefined
  const importedBinding = binding?.declarations?.some(
    typescript.isImportSpecifier,
  )
  if (deferredMock && !importedBinding) {
    return undefined
  }

  return node.arguments[0]
}

function nativeImport(
  moduleName: string,
  importedName: string,
  identifier: Identifier,
  source: SourceFile,
): boolean {
  const binding = bindingFor(identifier, source)
  const [specifier] = binding?.declarations ?? []
  if (!specifier || !typescript.isImportSpecifier(specifier)) {
    return false
  }

  const clause = specifier.parent.parent
  const path = clause.parent.moduleSpecifier
  const imported = specifier.propertyName ?? specifier.name
  const nativeModule =
    typescript.isStringLiteral(path) && path.text === moduleName
  const valueBinding = !clause.isTypeOnly && !specifier.isTypeOnly

  return nativeModule && valueBinding && imported.text === importedName
}

function moduleUrl(expression: Expression): boolean {
  if (
    !typescript.isPropertyAccessExpression(expression) ||
    expression.name.text !== 'url'
  ) {
    return false
  }

  const { expression: meta } = expression

  return (
    typescript.isMetaProperty(meta) &&
    meta.keywordToken === typescript.SyntaxKind.ImportKeyword &&
    meta.name.text === 'meta'
  )
}

function fileUrlSpecifier(
  node: Node,
  source: SourceFile,
): Expression | undefined {
  if (
    !typescript.isNewExpression(node) ||
    !typescript.isIdentifier(node.expression)
  ) {
    return undefined
  }

  const { parent } = node
  if (!typescript.isCallExpression(parent) || parent.arguments[0] !== node) {
    return undefined
  }

  const oneArgument = parent.arguments.length === 1
  const globalConstructor =
    node.expression.text === 'URL' && !bindingFor(node.expression, source)
  if (!oneArgument || !globalConstructor) {
    return undefined
  }

  const converter = parent.expression
  const nativeConverter =
    typescript.isIdentifier(converter) &&
    nativeImport('node:url', 'fileURLToPath', converter, source)
  const [filename, base] = node.arguments ?? []
  const hasArguments = filename && base && node.arguments?.length === 2
  const relativeModule = hasArguments && moduleUrl(base)
  if (!nativeConverter || !relativeModule) {
    return undefined
  }

  return filename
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

  return vitestFixtureSpecifier(node, source) ?? fileUrlSpecifier(node, source)
}

function launchedScript(
  literal: StringLiteral,
  file: SourceFile,
  moves: ReadonlyMap<string, string>,
): Replacement | undefined {
  const parameters = literal.parent
  if (
    !typescript.isArrayLiteralExpression(parameters) ||
    parameters.elements[0] !== literal
  ) {
    return undefined
  }

  const call = parameters.parent
  if (!typescript.isCallExpression(call) || call.arguments[1] !== parameters) {
    return undefined
  }

  const [runtime] = call.arguments
  if (!runtime || !typescript.isPropertyAccessExpression(runtime)) {
    return undefined
  }

  const launcher = call.expression
  const nodeRuntime =
    runtime.getText() === 'process.execPath' &&
    typescript.isIdentifier(runtime.expression)
  if (!nodeRuntime || bindingFor(runtime.expression, file)) {
    return undefined
  }

  const nativeSpawn =
    typescript.isIdentifier(launcher) &&
    nativeImport('node:child_process', 'spawnSync', launcher, file)
  if (
    !nativeSpawn ||
    !/[/\\]tests[/\\][\w-]+\.test\.m[jt]s$/u.test(file.fileName)
  ) {
    return undefined
  }

  const predecessor = literal.text
  const successor = predecessor.slice(0, -3) + 'mts'
  const root = resolve(dirname(file.fileName), '..')
  if (moves.get(resolve(root, predecessor)) !== resolve(root, successor)) {
    return undefined
  }

  const start = literal.getStart(file) + 1
  const finish = literal.getEnd() - 1

  return { start, finish, successor, predecessor }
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
    const argument =
      typescript.isStringLiteral(node) &&
      /^scripts\/(?:[\w-]+\/)*[\w-]+\.mjs$/u.test(node.text)
    const path = argument ? node : importedPath(node, file)
    if (path && typescript.isStringLiteral(path)) {
      const edit = argument
        ? launchedScript(path, file, moves)
        : replacement(path, file, moves)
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
