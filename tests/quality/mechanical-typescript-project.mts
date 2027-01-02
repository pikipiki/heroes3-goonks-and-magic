import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import typescript from 'typescript'

import { portableTypeDiagnostic } from './type-diagnostic-paths.mts'

import type { CompilerOptions, Diagnostic, Program } from 'typescript'

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url))
const QUALITY_CONFIG = resolve(REPOSITORY, 'tsconfig.quality.json')

function diagnosticText(diagnostic: Diagnostic): string {
  const compilerMessage = typescript.flattenDiagnosticMessageText(
    diagnostic.messageText,
    '\n',
  )
  const message = portableTypeDiagnostic(compilerMessage)
  const { file, start, code } = diagnostic
  if (!file || start === undefined) {
    return `TS${code}: ${message}`
  }

  const location = file.getLineAndCharacterOfPosition(start)
  const filename = relative(REPOSITORY, file.fileName)

  return `${filename}(${location.line + 1},${location.character + 1}): TS${code}: ${message}`
}

export function compilerOptions(): CompilerOptions {
  const read = typescript.readConfigFile(
    QUALITY_CONFIG,
    typescript.sys.readFile,
  )
  if (read.error) {
    throw new Error(diagnosticText(read.error))
  }

  const config: unknown = read.config
  const parsed = typescript.parseJsonConfigFileContent(
    config,
    typescript.sys,
    REPOSITORY,
  )
  const [first] = parsed.errors
  if (first) {
    throw new Error(diagnosticText(first))
  }

  return parsed.options
}

const PARSED_FILES = new WeakMap<
  CompilerOptions,
  Map<string, typescript.SourceFile>
>()

export function virtualProject(
  virtual: ReadonlyMap<string, string>,
  options: CompilerOptions,
  consumers: Iterable<string> = [],
): Program {
  const syntax =
    PARSED_FILES.get(options) ?? new Map<string, typescript.SourceFile>()
  PARSED_FILES.set(options, syntax)

  const host = typescript.createCompilerHost(options)
  const nativeGetSourceFile = host.getSourceFile
  const nativeFileExists = host.fileExists
  const nativeReadFile = host.readFile

  host.getSourceFile = function getSourceFile(
    name,
    language,
    onError,
    create,
  ): typescript.SourceFile | undefined {
    const cached = syntax.get(name)
    const reuseAllowed = !create && cached !== undefined
    if (reuseAllowed && typeof language !== 'number') {
      const sameFormat = cached.impliedNodeFormat === language.impliedNodeFormat
      const sameLanguage = cached.languageVersion === language.languageVersion
      const sameSyntax = sameFormat && sameLanguage
      if (sameSyntax && cached.text === host.readFile(name)) {
        return cached
      }
    }

    const source = virtual.get(name)
    if (source !== undefined) {
      return typescript.createSourceFile(name, source, language, true)
    }

    return nativeGetSourceFile(name, language, onError, create)
  }

  host.fileExists = function fileExists(name): boolean {
    return virtual.has(name) || nativeFileExists(name)
  }

  host.readFile = function readFile(name): string | undefined {
    return virtual.get(name) ?? nativeReadFile(name)
  }

  const runtimeContracts = [
    resolve(REPOSITORY, 'scripts/fs-directory-names.d.mts'),
    resolve(REPOSITORY, 'tests/quality/node_modules/vite/client.d.ts'),
    resolve(REPOSITORY, 'tests/quality/boot-install-window.d.mts'),
    resolve(REPOSITORY, 'tests/quality/estree-jsx.d.mts'),
    resolve(REPOSITORY, 'tests/quality/stat-sync-binding.d.mts'),
    resolve(REPOSITORY, 'tests/quality/node-assert-throws.d.mts'),
    resolve(REPOSITORY, 'src/browser/battle-sprite-bounds.d.mts'),
    resolve(REPOSITORY, 'src/browser/engine-globals.d.mts'),
    resolve(REPOSITORY, 'work/browser-tests/material-matrix-globals.d.mts'),
  ]
  const rootNames = [...virtual.keys(), ...runtimeContracts, ...consumers]
  const project = typescript.createProgram(rootNames, options, host)
  syntax.clear()
  for (const tree of project.getSourceFiles()) {
    syntax.set(tree.fileName, tree)
  }

  return project
}

export function compilerDiagnostics(
  project: Program,
  filenames?: ReadonlySet<string>,
): Map<string, string[]> {
  const results = new Map<string, string[]>()
  const diagnostics =
    filenames === undefined
      ? typescript.getPreEmitDiagnostics(project)
      : project
          .getSourceFiles()
          .filter((source) => filenames.has(source.fileName))
          .flatMap((source) =>
            typescript.getPreEmitDiagnostics(project, source),
          )
  for (const diagnostic of diagnostics) {
    const file = diagnostic.file?.fileName
    if (!file) {
      throw new Error(diagnosticText(diagnostic))
    }

    const existing = results.get(file) ?? []
    existing.push(diagnosticText(diagnostic))
    results.set(file, existing)
  }

  return results
}

export function checkVirtualTypescript(
  virtual: ReadonlyMap<string, string>,
  options = compilerOptions(),
): Map<string, string[]> {
  const project = virtualProject(virtual, options)

  return compilerDiagnostics(project)
}
