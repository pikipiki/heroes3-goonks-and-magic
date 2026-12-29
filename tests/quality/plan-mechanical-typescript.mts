import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { extname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import typescript from 'typescript'
import { z } from 'zod'

import {
  sameErasedJsxModule,
  sameErasedModule,
} from './check-erased-module.mts'
import { inferCandidates } from './infer-mechanical-parameters.mts'
import { inferDictionaryAnnotations } from './infer-mechanical-dictionaries.mts'
import { inferStyleAnnotations } from './infer-mechanical-style.mts'

import type { CompilerOptions, Diagnostic, Program } from 'typescript'

const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url))
const QUALITY_CONFIG = resolve(REPOSITORY, 'tsconfig.quality.json')
const SCOPE_COMMAND = 'tests/quality/scope-reconcile.mjs'
const BATCH_SIZE = 50
const REPLACEMENT_SUFFIX = new Map([
  ['.cjs', '.cts'],
  ['.mjs', '.mts'],
  ['.jsx', '.tsx'],
])
const ACTIVE_SCOPE = z.object({
  active_source: z.array(z.string()),
  active_tool: z.array(z.string()),
  active_test: z.array(z.string()),
  design_prototype: z.array(z.string()),
})

function candidates(requested: readonly string[]): string[] {
  const serialized = execFileSync(
    process.execPath,
    [SCOPE_COMMAND, '--javascript-scope'],
    {
      cwd: REPOSITORY,
      encoding: 'utf8',
    },
  )
  const rawScope: unknown = JSON.parse(serialized)
  const scope = ACTIVE_SCOPE.parse(rawScope)
  const planned = [
    ...scope.active_source,
    ...scope.active_tool,
    ...scope.active_test,
    ...scope.design_prototype,
  ]
  const tooling =
    /^(?:scripts\/|tests\/|tools\/|work\/browser-tests\/|docs\/design-prototypes\/|docs\/ui-audit\/|prettier\.config)/u
  const supported = planned.filter((path) => {
    const supportedExtension = REPLACEMENT_SUFFIX.has(extname(path))

    return supportedExtension && tooling.test(path)
  })
  if (!requested.length) {
    return supported
  }

  const allowed = new Set(supported)
  for (const path of requested) {
    if (!allowed.has(path)) {
      throw new Error('The active migration inventory does not include ' + path)
    }
  }

  const uniquePaths = new Set(requested)

  return [...uniquePaths]
}

function replacement(path: string): string {
  const suffix = extname(path)
  const target = REPLACEMENT_SUFFIX.get(suffix)
  if (!target) {
    throw new Error('Unsupported JavaScript source: ' + path)
  }

  return resolve(REPOSITORY, path.slice(0, -suffix.length) + target)
}

function diagnosticText(diagnostic: Diagnostic): string {
  const message = typescript.flattenDiagnosticMessageText(
    diagnostic.messageText,
    '\n',
  )
  const { file, start, code } = diagnostic
  if (!file || start === undefined) {
    return `TS${code}: ${message}`
  }

  const location = file.getLineAndCharacterOfPosition(start)
  const filename = relative(REPOSITORY, file.fileName)

  return `${filename}(${location.line + 1},${location.character + 1}): TS${code}: ${message}`
}

function compilerOptions(): CompilerOptions {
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

function assertionsBeforeCompile(
  path: string,
  target: string,
  source: string,
): void {
  if (existsSync(target)) {
    throw new Error('The destination already exists for ' + path)
  }

  if (target.endsWith('.tsx')) {
    return
  }

  if (!sameErasedModule(source, source)) {
    throw new Error(
      'The mechanical rename cannot preserve executable code in ' + path,
    )
  }
}

function virtualProject(
  virtual: ReadonlyMap<string, string>,
  options: CompilerOptions,
): Program {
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

  const engineContracts = [
    resolve(REPOSITORY, 'src/browser/battle-sprite-bounds.d.mts'),
    resolve(REPOSITORY, 'src/browser/engine-globals.d.mts'),
  ]
  const rootNames = [...virtual.keys(), ...engineContracts]
  const project = typescript.createProgram(rootNames, options, host)

  return project
}

export function checkVirtualTypescript(
  virtual: ReadonlyMap<string, string>,
  options = compilerOptions(),
): Map<string, string[]> {
  const results = new Map<string, string[]>()
  const project = virtualProject(virtual, options)
  const diagnostics = typescript.getPreEmitDiagnostics(project)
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

function inferredCandidates(
  virtual: ReadonlyMap<string, string>,
  options: CompilerOptions,
): Map<string, string> {
  const annotated = inferCandidates(virtual, options)
  const inferred = new Map([...virtual, ...annotated])
  const initial = virtualProject(inferred, options)
  const initialChecker = initial.getTypeChecker()
  const dictionaries = new Map<string, string>()
  for (const [filename] of inferred) {
    const source = initial.getSourceFile(filename)
    if (!source) {
      continue
    }

    const diagnostics = initial.getSemanticDiagnostics(source)
    const candidate = inferDictionaryAnnotations(
      source,
      initialChecker,
      diagnostics,
    )
    if (candidate !== source.text) {
      dictionaries.set(filename, candidate)
    }
  }

  const project =
    dictionaries.size === 0
      ? initial
      : virtualProject(new Map([...inferred, ...dictionaries]), options)
  const checker = project.getTypeChecker()
  const changes = new Map<string, string>()
  for (const [filename, original] of virtual) {
    const parsed = project.getSourceFile(filename)
    if (!parsed) {
      continue
    }

    const testSupport = filename.startsWith(
      resolve(REPOSITORY, 'tests/quality') + '/',
    )
    const strictBeforeStyle =
      project.getSemanticDiagnostics(parsed).length === 0
    const needsStyle = testSupport && strictBeforeStyle
    const candidate = needsStyle
      ? inferStyleAnnotations(parsed, checker)
      : parsed.text
    if (candidate === original) {
      continue
    }

    try {
      const compare = filename.endsWith('.tsx')
        ? sameErasedJsxModule
        : sameErasedModule
      if (compare(original, candidate)) {
        changes.set(filename, candidate)
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error
      }
    }
  }

  return changes
}

function typecheck(
  batch: readonly string[],
  options: CompilerOptions,
  annotate: boolean,
): { diagnostics: Map<string, string[]>; annotations: Map<string, string> } {
  const virtual = new Map<string, string>()
  const results = new Map<string, string[]>()
  for (const path of batch) {
    const target = replacement(path)
    try {
      const source = readFileSync(resolve(REPOSITORY, path), 'utf8')
      assertionsBeforeCompile(path, target, source)
      virtual.set(target, source)
    } catch (error) {
      results.set(target, [String(error)])
    }
  }

  const annotations = annotate
    ? inferredCandidates(virtual, options)
    : new Map<string, string>()
  const checked = checkVirtualTypescript(
    new Map([...virtual, ...annotations]),
    options,
  )
  const diagnostics = new Map([...results, ...checked])

  return { diagnostics, annotations }
}

function main(requested: readonly string[]): void {
  const annotate = requested.includes('--annotate')
  const paths = requested.filter((path) => path !== '--annotate')
  const selected = candidates(paths)
  const options = compilerOptions()
  for (let start = 0; start < selected.length; start += BATCH_SIZE) {
    const batch = selected.slice(start, start + BATCH_SIZE)
    const { diagnostics, annotations } = typecheck(batch, options, annotate)
    for (const path of batch) {
      const target = replacement(path)
      const messages = diagnostics.get(target) ?? []
      const result = {
        source: path,
        target: relative(REPOSITORY, target),
        diagnostics: messages,
        candidate: messages.length === 0 ? annotations.get(target) : undefined,
      }
      process.stdout.write(JSON.stringify(result) + '\n')
    }
  }
}

const entry = resolve(process.argv[1] ?? '')
if (entry === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
}
