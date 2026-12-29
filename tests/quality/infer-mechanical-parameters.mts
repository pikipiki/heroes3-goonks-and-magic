import { fileURLToPath } from 'node:url'

import typescript from 'typescript'

import type {
  CodeFixAction,
  CompilerOptions,
  FileTextChanges,
  LanguageService,
  TextChange,
} from 'typescript'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const INFERABLE = new Set([7006, 7019, 7031, 7034, 7044])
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
    const isAnnotation = text.startsWith(':') && !UNSAFE_TYPE.test(text)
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

function fileEdits(
  service: LanguageService,
  filename: string,
): Map<number, string> {
  const edits = new Map<number, string>()
  const diagnostics = service.getSemanticDiagnostics(filename)
  for (const { code, start, length } of diagnostics) {
    const usable = start !== undefined && length !== undefined
    if (!usable || !INFERABLE.has(code)) {
      continue
    }

    const finish = start + length
    const fixes = codeFixes(service, filename, start, finish, code)
    const inference = fixes.find(({ fixName }) => fixName === 'inferFromUsage')
    if (inference) {
      const changes = localChanges(inference.changes, filename)
      for (const { span, newText } of changes) {
        edits.set(span.start, newText)
      }
    }
  }

  return edits
}

export function inferCandidates(
  files: ReadonlyMap<string, string>,
  options: CompilerOptions,
): Map<string, string> {
  const service = snapshots(files, options)
  const annotated = new Map<string, string>()
  try {
    for (const [filename, source] of files) {
      const edits = [...fileEdits(service, filename)].sort(
        ([first], [second]) => second - first,
      )
      let output = source
      for (const [offset, text] of edits) {
        output = output.slice(0, offset) + text + output.slice(offset)
      }

      if (output !== source) {
        annotated.set(filename, output)
      }
    }
  } finally {
    service.dispose()
  }

  return annotated
}
