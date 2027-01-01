import { fileURLToPath } from 'node:url'

import typescript from 'typescript'

import { forwardedParameterType } from './infer-forwarded-parameter.mts'
import { inferAssignmentAnnotations } from './infer-mechanical-assignments.mts'
import { inferBrowserPageParameters } from './infer-mechanical-playwright-page.mts'
import { portableTypeDiagnostic } from './type-diagnostic-paths.mts'

import type {
  CodeFixAction,
  CompilerOptions,
  FileTextChanges,
  LanguageService,
  Node,
  ParameterDeclaration,
  SourceFile,
  TextChange,
  TypeChecker,
} from 'typescript'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const PRIMITIVE_EDIT = /^(?:\(|\)|:\s*(?:string|number|boolean)\)?)$/u
const INFERABLE = new Set([7006, 7019, 7031, 7034, 7044])
const IMPLICIT_PARAMETER = new Set([7006, 7019])
const UNSAFE_TYPE = /\b(?:any|as)\b|@ts-|!/u

function snapshots(
  files: ReadonlyMap<string, string>,
  options: CompilerOptions,
): LanguageService {
  function readFile(filename: string): string | undefined {
    return files.get(filename) ?? typescript.sys.readFile(filename)
  }

  function scriptSnapshot(
    filename: string,
  ): typescript.IScriptSnapshot | undefined {
    const source = readFile(filename)
    if (source !== undefined) {
      return typescript.ScriptSnapshot.fromString(source)
    }

    return undefined
  }

  function compilationSettings(): CompilerOptions {
    return options
  }

  function projectRoot(): string {
    return ROOT
  }

  function scriptFileNames(): string[] {
    return [...files.keys()]
  }

  function scriptVersion(): string {
    return '0'
  }

  function fileExists(filename: string): boolean {
    return files.has(filename) || typescript.sys.fileExists(filename)
  }

  const service = typescript.createLanguageService({
    getCompilationSettings: compilationSettings,
    getCurrentDirectory: projectRoot,
    getDefaultLibFileName: typescript.getDefaultLibFilePath,
    getScriptFileNames: scriptFileNames,
    getScriptVersion: scriptVersion,
    getScriptSnapshot: scriptSnapshot,
    fileExists,
    readFile,
    readDirectory: typescript.sys.readDirectory,
    directoryExists: typescript.sys.directoryExists,
    getDirectories: typescript.sys.getDirectories,
  })

  return service
}

function localChanges(
  changes: readonly FileTextChanges[],
  filename: string,
): readonly TextChange[] {
  const [target] = changes
  const local = changes.length === 1 && target?.fileName === filename
  if (!local) {
    return []
  }

  const erasable = target.textChanges.every(({ span, newText }) => {
    const text = newText.trim()
    const isPortable = portableTypeDiagnostic(text) === text
    const safeType = !UNSAFE_TYPE.test(text) && isPortable
    const isAnnotation = text.startsWith(':') && safeType
    const isParenthesis = text === '(' || text === ')'
    const validAddition = isAnnotation || isParenthesis

    return span.length === 0 && validAddition
  })

  return erasable ? target.textChanges : []
}

function codeFixes(
  service: LanguageService,
  filename: string,
  start: number,
  finish: number,
  code: number,
): readonly CodeFixAction[] {
  try {
    return service.getCodeFixesAtPosition(
      filename,
      start,
      finish,
      [code],
      {},
      {
        autoImportFileExcludePatterns: ['**/node_modules/**'],
      },
    )
  } catch (error) {
    const internalError =
      error instanceof Error && error.message.startsWith('Debug Failure.')
    if (!internalError) {
      throw error
    }

    return []
  }
}

function parameterAt(
  node: Node,
  offset: number,
): ParameterDeclaration | undefined {
  const inside = offset >= node.getFullStart() && offset < node.getEnd()
  if (!inside) {
    return undefined
  }

  const untyped = typescript.isParameter(node) && node.type === undefined
  if (untyped && typescript.isIdentifier(node.name)) {
    return node
  }

  return typescript.forEachChild(node, (child) => parameterAt(child, offset))
}

function annotateFallback(
  source: SourceFile,
  checker: TypeChecker,
  offset: number,
  edits: Map<number, string>,
): void {
  const parameter = parameterAt(source, offset)
  if (!parameter) {
    return
  }

  const owner = parameter.parent
  const arrow = typescript.isArrowFunction(owner)
  const hasParentheses = owner
    .getChildren(source)
    .some((child) => child.kind === typescript.SyntaxKind.OpenParenToken)
  const unwrapped = arrow && !hasParentheses
  const forwarded = forwardedParameterType(parameter, checker)
  const fallback = parameter.dotDotDotToken ? 'unknown[]' : 'unknown'
  const annotation = ': ' + (forwarded ?? fallback)
  if (unwrapped) {
    edits.set(parameter.getStart(source), '(')
    edits.set(parameter.name.getEnd(), annotation + ')')

    return
  }

  const tail = parameter.questionToken ?? parameter.name
  edits.set(tail.getEnd(), annotation)
}

function fileEdits(
  service: LanguageService,
  filename: string,
  primitivesOnly = false,
): Map<number, string> {
  const edits = new Map<number, string>()
  const program = service.getProgram()
  const source = program?.getSourceFile(filename)
  const canAnnotate = source && program
  const diagnostics = service.getSemanticDiagnostics(filename)
  for (const { code, start, length } of diagnostics) {
    const usable = start !== undefined && length !== undefined
    if (!usable || !INFERABLE.has(code)) {
      continue
    }

    if (primitivesOnly && !IMPLICIT_PARAMETER.has(code)) {
      continue
    }

    const finish = start + length
    const fixes = codeFixes(service, filename, start, finish, code)
    const inference = fixes.find(({ fixName }) => fixName === 'inferFromUsage')
    const changes = inference ? localChanges(inference.changes, filename) : []
    if (
      primitivesOnly &&
      !changes.every(({ newText }) => PRIMITIVE_EDIT.test(newText.trim()))
    ) {
      continue
    }

    const insertions = Map.groupBy(changes, ({ span }) => span.start)
    for (const [offset, fragments] of insertions) {
      const annotation = fragments.map(({ newText }) => newText).join('')
      edits.set(offset, annotation)
    }

    const useFallback = changes.length === 0 && IMPLICIT_PARAMETER.has(code)
    const allowFallback = !primitivesOnly && canAnnotate
    if (allowFallback && useFallback) {
      annotateFallback(source, program.getTypeChecker(), start, edits)
    }
  }

  return edits
}

function assignmentCandidates(
  files: ReadonlyMap<string, string>,
  service: LanguageService,
): Map<string, string> {
  const sources = new Map<string, string>()
  const project = service.getProgram()
  if (!project) {
    return sources
  }

  const checker = project.getTypeChecker()
  for (const filename of files.keys()) {
    const source = project.getSourceFile(filename)
    if (!source) {
      continue
    }

    const diagnostics = project.getSemanticDiagnostics(source)
    const candidate = inferAssignmentAnnotations(source, checker, diagnostics)
    if (candidate !== source.text) {
      sources.set(filename, candidate)
    }
  }

  return sources
}

function applyAnnotations(source: string, edits: Map<number, string>): string {
  const ordered = [...edits].sort(([first], [second]) => second - first)
  let output = source
  for (const [offset, text] of ordered) {
    output = output.slice(0, offset) + text + output.slice(offset)
  }

  return output
}

export function inferPrimitiveParameters(
  files: ReadonlyMap<string, string>,
  options: CompilerOptions,
): Map<string, string> {
  const service = snapshots(files, options)
  const proposals = new Map<string, string>()
  try {
    for (const [filename, source] of files) {
      const edits = fileEdits(service, filename, true)
      if (edits.size) {
        proposals.set(filename, applyAnnotations(source, edits))
      }
    }
  } finally {
    service.dispose()
  }

  return proposals
}

export function inferCandidates(
  files: ReadonlyMap<string, string>,
  options: CompilerOptions,
): Map<string, string> {
  const withBrowserTypes = new Map<string, string>()
  for (const [filename, source] of files) {
    const candidate = inferBrowserPageParameters(filename, source)
    withBrowserTypes.set(filename, candidate)
  }

  let service = snapshots(withBrowserTypes, options)
  const annotated = new Map<string, string>()
  try {
    const assignmentTypes = assignmentCandidates(withBrowserTypes, service)
    const withLocalTypes = new Map([...withBrowserTypes, ...assignmentTypes])
    if (assignmentTypes.size > 0) {
      service.dispose()
      service = snapshots(withLocalTypes, options)
    }

    for (const [filename, source] of withLocalTypes) {
      const output = applyAnnotations(source, fileEdits(service, filename))
      if (output !== files.get(filename)) {
        annotated.set(filename, output)
      }
    }
  } finally {
    service.dispose()
  }

  return annotated
}
