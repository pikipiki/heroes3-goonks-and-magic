import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import typescript from 'typescript'
import { z } from 'zod'

import { inferVitestCaseTypes } from './infer-mechanical-test-cases.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

import { portableTypeDiagnostic } from './type-diagnostic-paths.mts'

import type { SourceFile, Symbol, TypeChecker } from 'typescript'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const MAX_CONTRACT_LENGTH = 12_000
const trackedDeclaration = new Map<string, string | undefined>()
const ACTIVE = z.object({
  active_source: z.array(z.string()),
  active_tool: z.array(z.string()),
  active_test: z.array(z.string()),
  design_prototype: z.array(z.string()),
})
const SOURCE =
  /^(?:scripts\/|tests\/|tools\/|work\/browser-tests\/|docs\/design-prototypes\/|docs\/ui-audit\/).*\.mjs$/u

function activeScope(): z.infer<typeof ACTIVE> {
  const serialized = execFileSync(
    process.execPath,
    ['tests/quality/scope-reconcile.mjs', '--javascript-scope'],
    { cwd: ROOT, encoding: 'utf8' },
  )
  const decoded: unknown = JSON.parse(serialized)

  return ACTIVE.parse(decoded)
}

function committedSource(filename: string): string {
  const working = readFileSync(resolve(ROOT, filename), 'utf8')
  const committed = execFileSync('git', ['show', 'HEAD:' + filename], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  if (working !== committed) {
    throw new Error('Review the uncommitted changes before sending ' + filename)
  }

  return working
}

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

function verifiedDeclaration(
  filename: string,
  working: string,
): string | undefined {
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

  const committed = trackedDeclaration.get(filename)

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
    if (
      projectFile &&
      file.isDeclarationFile &&
      file.text.length <= MAX_CONTRACT_LENGTH
    ) {
      const committed = verifiedDeclaration(filename, file.text)
      if (committed !== undefined) {
        references.set(filename, committed)
      }
    }
  }
}

function referenceSignatures(
  source: SourceFile,
  checker: TypeChecker,
): Record<string, string> {
  const references = new Map<string, string>()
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
    const names = new Set(
      bindings && typescript.isNamedImports(bindings)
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
      references.set(
        moduleSpecifier.text,
        portableTypeDiagnostic(contract).slice(0, MAX_CONTRACT_LENGTH),
      )
    }
  }

  return Object.fromEntries(references)
}

function dependencies(filename: string, known: ReadonlySet<string>): string[] {
  const source = readFileSync(resolve(ROOT, filename), 'utf8')
  const { importedFiles } = typescript.preProcessFile(source, true, true)
  const paths = importedFiles.map(({ fileName }) =>
    relative(ROOT, resolve(ROOT, dirname(filename), fileName)),
  )

  return paths.filter((dependency) => known.has(dependency))
}

function orderHelpers(scope: z.infer<typeof ACTIVE>): string[] {
  const tooling = scope.active_source.concat(scope.active_tool)
  const active = tooling
    .concat(scope.active_test)
    .filter((filename) => SOURCE.test(filename))
  const candidates = new Set(
    active.filter((filename) => !filename.endsWith('.test.mjs')),
  )
  const incoming = new Map<string, number>()
  for (const filename of active) {
    for (const dependency of dependencies(filename, candidates)) {
      incoming.set(dependency, (incoming.get(dependency) ?? 0) + 1)
    }
  }

  const helpers = new Set(
    tooling.filter((filename) => candidates.has(filename)),
  )
  for (const dependency of incoming.keys()) {
    helpers.add(dependency)
  }

  const visiting = new Set<string>()
  const ordered = new Set<string>()

  function visit(filename: string): void {
    if (visiting.has(filename) || ordered.has(filename)) {
      return
    }

    visiting.add(filename)
    for (const dependency of dependencies(filename, helpers)) {
      visit(dependency)
    }

    visiting.delete(filename)
    ordered.add(filename)
  }

  const priorities = [...helpers].sort(
    (first, second) => (incoming.get(second) ?? 0) - (incoming.get(first) ?? 0),
  )
  for (const filename of priorities) {
    visit(filename)
  }

  return [...ordered]
}

function literalCaseHints(
  source: SourceFile,
): { line: number; text: string }[] {
  const candidate = inferVitestCaseTypes(source)
  if (candidate === source.text) {
    return []
  }

  const original = source.text.split('\n')
  const lines = candidate.split('\n')
  const hints = []
  for (const [index, text] of lines.entries()) {
    if (original[index] !== text) {
      hints.push({ line: index + 1, text: text.trim() })
    }
  }

  return hints
}

function prepare(requested: readonly string[], output: string): void {
  const scope = activeScope()
  const active = new Set(Object.values(scope).flat())
  const files = requested.length === 0 ? orderHelpers(scope) : requested
  const originals = new Map<string, string>()
  const typed = new Map<string, string>()
  for (const filename of files) {
    if (!active.has(filename) || !SOURCE.test(filename)) {
      throw new Error('Source hors périmètre actif : ' + filename)
    }

    const source = committedSource(filename)
    const target = filename.replace(/\.mjs$/u, '.mts')
    originals.set(filename, source)
    typed.set(resolve(ROOT, target), source)
  }

  const project = virtualProject(typed, compilerOptions())
  const errors = compilerDiagnostics(project)
  const checker = project.getTypeChecker()
  const entries = []
  for (const [filename, source] of originals) {
    const target = filename.replace(/\.mjs$/u, '.mts')
    const absolute = resolve(ROOT, target)
    const parsed = project.getSourceFile(absolute)
    if (!parsed) {
      throw new Error('Missing compiler source ' + target)
    }

    entries.push({
      input_path: filename,
      output_path: target,
      source,
      diagnostics: errors.get(absolute) ?? [],
      references: referenceSignatures(parsed, checker),
      case_type_hints: literalCaseHints(parsed),
    })
  }

  writeFileSync(output, JSON.stringify(entries, null, 2) + '\n', {
    mode: 0o600,
  })
}

const [, , output, ...requested] = process.argv
if (!output) {
  throw new Error(
    'Usage: prepare-deepseek-types-only.mts OUTPUT.json [SOURCE.mjs ...]',
  )
}

if (requested.length === 0) {
  writeFileSync(
    output,
    JSON.stringify(orderHelpers(activeScope()), null, 2) + '\n',
    { mode: 0o600 },
  )
} else {
  prepare(requested, output)
}
