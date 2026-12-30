import typescript from 'typescript'

import { virtualProject } from './mechanical-typescript-project.mts'

import type {
  Diagnostic,
  Node,
  Program,
  SourceFile,
  Symbol,
  TypeChecker,
} from 'typescript'

const MISSING_TYPE_NAME = new Set([2304, 2503, 2552])
const BROWSER_TEST_PATH = /(?:^|[/\\])work[/\\]browser-tests[/\\]/u
const PLAYWRIGHT_TYPES = new Set([
  'Browser',
  'Locator',
  'Page',
  'PageScreenshotOptions',
])

function typeRoot(name: typescript.EntityName): typescript.Identifier {
  return typescript.isQualifiedName(name) ? typeRoot(name.left) : name
}

function unresolvedTypeNames(
  source: SourceFile,
  diagnostics: readonly Diagnostic[],
): Set<string> {
  const missing = diagnostics.filter(({ code }) => MISSING_TYPE_NAME.has(code))
  const offsets = new Set(missing.map(({ start }) => start))
  const names = new Set<string>()

  function collect(node: Node): void {
    if (typescript.isTypeReferenceNode(node)) {
      const root = typeRoot(node.typeName)
      if (offsets.has(root.getStart(source))) {
        names.add(root.text)
      }
    }

    typescript.forEachChild(node, collect)
  }

  if (offsets.size > 0) {
    collect(source)
  }

  return names
}

function exportedType(symbol: Symbol, checker: TypeChecker): boolean {
  const alias = (symbol.flags & typescript.SymbolFlags.Alias) !== 0
  const declaration = alias ? checker.getAliasedSymbol(symbol) : symbol

  const typeOrNamespace =
    typescript.SymbolFlags.Type | typescript.SymbolFlags.Namespace

  return (declaration.flags & typeOrNamespace) !== 0
}

function typePaths(
  source: SourceFile,
  checker: TypeChecker,
  names: ReadonlySet<string>,
): Map<string, Set<string>> {
  const pathsByName = new Map<string, Set<string>>()
  for (const statement of source.statements) {
    if (!typescript.isImportDeclaration(statement)) {
      continue
    }

    const specifier = statement.moduleSpecifier
    const module = checker.getSymbolAtLocation(specifier)
    if (!typescript.isStringLiteral(specifier) || module === undefined) {
      continue
    }

    for (const symbol of checker.getExportsOfModule(module)) {
      if (!names.has(symbol.name) || !exportedType(symbol, checker)) {
        continue
      }

      const paths = pathsByName.get(symbol.name) ?? new Set<string>()
      paths.add(specifier.text)
      pathsByName.set(symbol.name, paths)
    }
  }

  if (BROWSER_TEST_PATH.test(source.fileName)) {
    for (const name of names) {
      if (PLAYWRIGHT_TYPES.has(name) && !pathsByName.has(name)) {
        pathsByName.set(name, new Set(['playwright-core']))
      }
    }
  }

  return pathsByName
}

function uniqueTypeImports(
  pathsByName: ReadonlyMap<string, Set<string>>,
): string[] {
  const namesByPath = new Map<string, string[]>()
  for (const [name, paths] of pathsByName) {
    const [path] = paths
    if (paths.size !== 1 || path === undefined) {
      continue
    }

    const names = namesByPath.get(path) ?? []
    names.push(name)
    namesByPath.set(path, names)
  }

  const declarations = [...namesByPath].map(([path, names]) => {
    const bindings = names.sort().join(', ')
    const specifier = JSON.stringify(path)

    return `import type { ${bindings} } from ${specifier}`
  })

  return declarations
}

export function inferExistingTypeImports(
  source: SourceFile,
  checker: TypeChecker,
  diagnostics: readonly Diagnostic[],
): string {
  const names = unresolvedTypeNames(source, diagnostics)
  const last = source.statements.findLast(typescript.isImportDeclaration)
  if (names.size === 0 || !last) {
    return source.text
  }

  const paths = typePaths(source, checker, names)
  const imports = uniqueTypeImports(paths)
  const offset = last.getEnd()
  const nextLine = source.text.indexOf('\n', offset)
  const lineEnd = nextLine < 0 ? source.text.length : nextLine
  const trailingText = source.text.slice(offset, lineEnd).trim()
  if (imports.length === 0 || trailingText !== '') {
    return source.text
  }

  return (
    source.text.slice(0, offset) +
    '\n' +
    imports.join('\n') +
    source.text.slice(offset)
  )
}

export function inferTypeImports(
  project: Program,
  files: ReadonlyMap<string, string>,
): Program {
  const checker = project.getTypeChecker()
  const imports = new Map<string, string>()
  for (const filename of files.keys()) {
    const source = project.getSourceFile(filename)
    if (!source) {
      continue
    }

    const diagnostics = project.getSemanticDiagnostics(source)
    const candidate = inferExistingTypeImports(source, checker, diagnostics)
    if (candidate !== source.text) {
      imports.set(filename, candidate)
    }
  }

  if (imports.size === 0) {
    return project
  }

  const updatedFiles = new Map([...files, ...imports])
  const compilerOptions = project.getCompilerOptions()

  return virtualProject(updatedFiles, compilerOptions)
}
