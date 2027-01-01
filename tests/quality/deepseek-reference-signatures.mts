import { spawnSync } from 'node:child_process'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import typescript from 'typescript'

import { portableTypeDiagnostic } from './type-diagnostic-paths.mts'

import type { Program, SourceFile, Symbol, TypeChecker } from 'typescript'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const MAX_CONTRACT_LENGTH = 12_000
const trackedDeclaration = new Map<string, string | undefined>()
const PROJECT_TYPE =
  /import\("\.\/((?:src|scripts|tests|tools|work\/browser-tests)\/[a-z\d_./-]+)"\)\.([a-z_$][\w$]*)/giu
const DECLARATION_SUFFIXES = ['', '.mts', '.d.mts', '.ts', '.d.ts']

function exportedType(
  symbol: Symbol,
  source: SourceFile,
  checker: TypeChecker,
): string {
  const aliased = Boolean(symbol.flags & typescript.SymbolFlags.Alias)
  const target = aliased ? checker.getAliasedSymbol(symbol) : symbol
  const exportedValue = Boolean(target.flags & typescript.SymbolFlags.Value)
  const type = exportedValue
    ? checker.getTypeOfSymbolAtLocation(target, source)
    : checker.getDeclaredTypeOfSymbol(target)
  const rendered = checker.typeToString(
    type,
    source,
    typescript.TypeFormatFlags.NoTruncation,
  )

  return `${symbol.name}: ${rendered}`
}

export function committedDeclaration(filename: string): string | undefined {
  if (!trackedDeclaration.has(filename)) {
    const snapshot = spawnSync('git', ['show', 'HEAD:' + filename], {
      cwd: ROOT,
      encoding: 'utf8',
    })
    if (snapshot.error) {
      throw snapshot.error
    }

    trackedDeclaration.set(
      filename,
      snapshot.status === 0 ? snapshot.stdout : undefined,
    )
  }

  return trackedDeclaration.get(filename)
}

function verifiedDeclaration(
  filename: string,
  working: string,
): string | undefined {
  const committed = committedDeclaration(filename)

  return committed === working ? committed : undefined
}

function addProjectDeclarations(
  symbol: Symbol,
  references: Map<string, string>,
): void {
  for (const declaration of symbol.declarations ?? []) {
    const file = declaration.getSourceFile()
    const filename = relative(ROOT, file.fileName)
    const ownTree = /^(?:src|scripts|tests|tools|work\/browser-tests)\//u.test(
      filename,
    )
    const projectFile = ownTree && !filename.includes('/node_modules/')
    const fitsContract =
      file.isDeclarationFile && file.text.length <= MAX_CONTRACT_LENGTH

    if (projectFile && fitsContract) {
      const committed = verifiedDeclaration(filename, file.text)
      if (committed !== undefined) {
        references.set(filename, committed)
      }
    }
  }
}

function contractSource(
  modulePath: string,
  project: Program,
): SourceFile | undefined {
  for (const suffix of DECLARATION_SUFFIXES) {
    const source = project.getSourceFile(resolve(ROOT, modulePath + suffix))
    if (source) {
      return source
    }
  }

  return undefined
}

function addReferencedTypes(
  signature: string,
  project: Program,
  references: Map<string, string>,
): void {
  for (const [, modulePath, name] of signature.matchAll(PROJECT_TYPE)) {
    if (!modulePath || !name) {
      continue
    }

    const source = contractSource(modulePath, project)
    if (!source) {
      continue
    }

    const filename = relative(ROOT, source.fileName)
    const declarationFile =
      source.isDeclarationFile && source.text.length <= MAX_CONTRACT_LENGTH
    if (declarationFile && !references.has(filename)) {
      const committed = verifiedDeclaration(filename, source.text)
      if (committed !== undefined) {
        references.set(filename, portableTypeDiagnostic(committed))
      }
    }

    const typeKey = filename + '#' + name
    if (references.has(filename) || references.has(typeKey)) {
      continue
    }

    const declaration = source.statements.find((statement) => {
      const typeDeclaration =
        typescript.isTypeAliasDeclaration(statement) ||
        typescript.isInterfaceDeclaration(statement)

      return typeDeclaration && statement.name.text === name
    })
    if (!declaration) {
      continue
    }

    const declared = declaration.getText(source)
    if (
      declared.length <= MAX_CONTRACT_LENGTH &&
      verifiedDeclaration(filename, source.text)
    ) {
      references.set(typeKey, portableTypeDiagnostic(declared))
    }
  }
}

export function referenceSignatures(
  source: SourceFile,
  project: Program,
): Record<string, string> {
  const checker = project.getTypeChecker()
  const references = new Map<string, string>()
  const sourcePath = relative(ROOT, source.fileName)
  const declarationPath = sourcePath.replace(/\.mts$/u, '.d.mts')
  const ownContract =
    declarationPath === sourcePath
      ? undefined
      : committedDeclaration(declarationPath)
  if (ownContract !== undefined && ownContract.length <= MAX_CONTRACT_LENGTH) {
    references.set(declarationPath, portableTypeDiagnostic(ownContract))
  }

  for (const statement of source.statements) {
    if (!typescript.isImportDeclaration(statement)) {
      continue
    }

    const { importClause, moduleSpecifier } = statement
    if (!importClause || !typescript.isStringLiteral(moduleSpecifier)) {
      continue
    }

    const symbol = checker.getSymbolAtLocation(moduleSpecifier)
    if (!symbol) {
      continue
    }

    const bindings = importClause.namedBindings
    const hasNamedImports = bindings && typescript.isNamedImports(bindings)
    const names = new Set(
      hasNamedImports
        ? bindings.elements.map(
            ({ name, propertyName }) => (propertyName ?? name).text,
          )
        : [],
    )
    if (importClause.name) {
      names.add('default')
    }

    const namespace = bindings && typescript.isNamespaceImport(bindings)
    addProjectDeclarations(symbol, references)
    const exports = checker.getExportsOfModule(symbol)
    const selected = exports.filter(
      (entry) => namespace || names.has(entry.name),
    )
    const signatures = selected.map((entry) =>
      exportedType(entry, source, checker),
    )
    const contract = signatures.join('\n')
    if (contract.length > 0) {
      const portable = portableTypeDiagnostic(contract).slice(
        0,
        MAX_CONTRACT_LENGTH,
      )
      references.set(moduleSpecifier.text, portable)
      addReferencedTypes(portable, project, references)
    }
  }

  return Object.fromEntries(references)
}
