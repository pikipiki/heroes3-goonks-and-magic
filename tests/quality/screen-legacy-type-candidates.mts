import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

import typescript from './node_modules/typescript/lib/typescript.js'
import { z } from 'zod'

import { structureProblems } from './code-structure.mts'
import { readabilityProblems } from './readability.mts'

import type { CompilerHost, Diagnostic, SourceFile } from 'typescript'

interface LegacyFile {
  readonly original: string
  readonly target: string
  readonly contents: string
  readonly imports: Readonly<Record<string, string>>
}

const ROOT = process.cwd()
const EXCLUSIONS_PATH = '.github/p09-screen-excluded.json'
const EXPLICIT_WORKFLOW =
  /(?:mobile-|runtime-pages|qualification-workflow|preflight-|scope-reconcile)/
const ERASABLE_DIAGNOSTICS = new Set([7006, 7008, 7019, 7031, 7034, 7044])
const PUBLIC_WEB = resolve(ROOT, 'web')
const TEST_FILE_PATTERN = /^tests\/(?:quality\/)?[^/]+\.test\.mjs$/u
const FUNCTION_ANNOTATION = 'func-style'

function git(argumentsList: readonly string[]): string {
  return execFileSync('git', argumentsList, { cwd: ROOT, encoding: 'utf8' })
}

function typedImport(file: string, specifier: string): string | undefined {
  if (!specifier.startsWith('.')) {
    return undefined
  }

  const location = resolve(ROOT, dirname(file), specifier)
  const publicFile = relative(PUBLIC_WEB, location)
  if (publicFile.startsWith('..') || existsSync(location)) {
    return undefined
  }

  const candidatePaths = [
    resolve(ROOT, 'src/browser', publicFile.replace(/\.mjs$/u, '.mts')),
    resolve(ROOT, 'generated/web', publicFile),
  ]
  const resolved = candidatePaths.find((candidate) => existsSync(candidate))
  if (resolved === undefined) {
    return undefined
  }

  return relative(resolve(ROOT, dirname(file)), resolved)
}

function requestCandidate(original: string): LegacyFile {
  const contents = readFileSync(original, 'utf8')
  const target = original.replace(/\.mjs$/u, '.mts')
  const parsed = typescript.createSourceFile(
    original,
    contents,
    typescript.ScriptTarget.Latest,
  )
  const imports: Record<string, string> = {}
  const replacements: { start: number; end: number; value: string }[] = []

  for (const statement of parsed.statements) {
    if (!typescript.isImportDeclaration(statement)) {
      continue
    }

    const clause = statement.moduleSpecifier
    if (!typescript.isStringLiteral(clause)) {
      continue
    }

    const destination = typedImport(original, clause.text)
    if (destination === undefined) {
      continue
    }

    imports[destination] = clause.text
    replacements.unshift({
      start: clause.getStart(parsed) + 1,
      end: clause.getEnd() - 1,
      value: destination,
    })
  }

  let replaced = contents
  for (const change of replacements) {
    replaced =
      replaced.slice(0, change.start) +
      change.value +
      replaced.slice(change.end)
  }

  return { original, target, contents: replaced, imports }
}

function createVirtualHost(candidates: readonly LegacyFile[]): CompilerHost {
  const options = typescript.readConfigFile(
    'tsconfig.quality.json',
    typescript.sys.readFile,
  )
  const config = typescript.parseJsonConfigFileContent(
    options.config,
    typescript.sys,
    ROOT,
  )
  const host = typescript.createCompilerHost(config.options)
  const virtual = new Map(
    candidates.map((candidate) => [
      resolve(ROOT, candidate.target),
      candidate.contents,
    ]),
  )
  const previousRead = host.readFile
  const previousExists = host.fileExists
  const previousGet = host.getSourceFile

  function read(file: string): string | undefined {
    return virtual.get(resolve(file)) ?? previousRead(file)
  }

  function exists(file: string): boolean {
    return virtual.has(resolve(file)) || previousExists(file)
  }

  const source: CompilerHost['getSourceFile'] = function obtainSource(
    file,
    language,
    onError,
    fresh,
  ): SourceFile | undefined {
    const contents = virtual.get(resolve(file))
    if (contents === undefined) {
      return previousGet(file, language, onError, fresh)
    }

    return typescript.createSourceFile(file, contents, language)
  }

  host.readFile = read
  host.fileExists = exists
  host.getSourceFile = source

  return host
}

function messages(errors: readonly Diagnostic[]): readonly string[] {
  return errors.map((error) => {
    const message = typescript.flattenDiagnosticMessageText(
      error.messageText,
      '\n',
    )
    return `TS${error.code}: ${message}`
  })
}

const exclusionsJson: unknown = JSON.parse(
  readFileSync(EXCLUSIONS_PATH, 'utf8'),
)
const exclusions = new Set(z.array(z.string()).parse(exclusionsJson))
const tracked = git(['ls-files', '-z', '--', 'tests'])
const candidates = tracked
  .split('\0')
  .filter((name) => TEST_FILE_PATTERN.test(name))
  .filter((name) => !EXPLICIT_WORKFLOW.test(name) && !exclusions.has(name))
  .filter((name) => !existsSync(name.replace(/\.mjs$/u, '.mts')))
  .map(requestCandidate)
const files = candidates.map((candidate) => resolve(candidate.target))
const host = createVirtualHost(candidates)
const options = typescript.readConfigFile(
  'tsconfig.quality.json',
  typescript.sys.readFile,
)
const config = typescript.parseJsonConfigFileContent(
  options.config,
  typescript.sys,
  ROOT,
)
const program = typescript.createProgram({
  rootNames: [...config.fileNames, ...files],
  options: config.options,
  host,
})
const ranked = []
for (const candidate of candidates) {
  const source = program.getSourceFile(resolve(candidate.target))
  if (!source) {
    continue
  }

  const errors = [
    ...program.getSyntacticDiagnostics(source),
    ...program.getSemanticDiagnostics(source),
  ]
  const constrained = errors.filter(
    (error) => !ERASABLE_DIAGNOSTICS.has(error.code),
  )
  const priorStructure = structureProblems(
    candidate.contents,
    candidate.original,
  )
  const strictStructure = structureProblems(
    candidate.contents,
    candidate.target,
  )
  const untrackedStyle = strictStructure.filter(
    (rule) => rule !== FUNCTION_ANNOTATION && !priorStructure.includes(rule),
  )
  const readability = readabilityProblems(candidate.contents, candidate.target)
  ranked.push({
    original: candidate.original,
    target: candidate.target,
    imports: candidate.imports,
    errors: messages(errors),
    runtimeRisk: constrained.length,
    untrackedStyle,
    readability,
    structure: strictStructure,
    bytes: candidate.contents.length,
  })
}

ranked.sort(
  (left, right) =>
    left.untrackedStyle.length - right.untrackedStyle.length ||
    left.runtimeRisk - right.runtimeRisk ||
    left.errors.length - right.errors.length ||
    left.bytes - right.bytes,
)
writeFileSync(
  process.env.RUNNER_TEMP + '/p09-next-screen.json',
  JSON.stringify(ranked, null, 2),
)
console.log(
  JSON.stringify({
    checked: ranked.length,
    strictAsWritten: ranked.filter((candidate) => candidate.errors.length === 0)
      .length,
    annotationsOnly: ranked.filter((candidate) => candidate.runtimeRisk === 0)
      .length,
    alsoStyleCompatible: ranked.filter(
      (candidate) =>
        candidate.runtimeRisk === 0 && candidate.untrackedStyle.length === 0,
    ).length,
  }),
)
