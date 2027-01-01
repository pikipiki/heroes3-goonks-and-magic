import typescript from 'typescript'
import { Linter } from 'eslint'
import { stripTypeScriptTypes } from 'node:module'

import type { FunctionDeclaration, SourceFile } from 'typescript'

const MAX_LINES = 80
const WIDTH = 80
const FUNCTION_RULE = 'max-lines-per-function'
const WRAPPED = /function \w+\(\r?\n/u
const PLAIN_HEADER = /^[\w\s,:<>()?\[\].|]+$/u

function compactHeader(
  tree: SourceFile,
  method: FunctionDeclaration,
): string | undefined {
  const { body, parameters, name } = method
  const missingType = !method.type || method.typeParameters !== undefined
  const unnamed = !body || !name
  if (unnamed || missingType) {
    return undefined
  }

  const start = method.getStart(tree)
  const header = tree.text.slice(start, body.getStart(tree))
  if (!WRAPPED.test(header) || !PLAIN_HEADER.test(header)) {
    return undefined
  }

  const names: string[] = []
  for (const parameter of parameters) {
    if (!parameter.type || !typescript.isIdentifier(parameter.name)) {
      return undefined
    }

    if (parameter.initializer || parameter.dotDotDotToken) {
      return undefined
    }

    names.push(parameter.name.text)
  }

  const prefix = tree.text.slice(start, name.end)
  const plain = prefix + '(' + names.join(', ') + ') {'
  const compact = header
    .replace(/\s+/gu, ' ')
    .replace('( ', '(')
    .replace(', )', ')')
  if (plain.length > WIDTH || compact.length + 1 <= WIDTH) {
    return undefined
  }

  return compact
}

export function lengthView(
  source: string,
  headers = new Set<number>(),
): string {
  if (!WRAPPED.test(source)) {
    return source
  }

  const tree = typescript.createSourceFile(
    'test.mts',
    source,
    typescript.ScriptTarget.Latest,
  )
  let result = source
  for (const statement of [...tree.statements].reverse()) {
    if (!typescript.isFunctionDeclaration(statement) || !statement.body) {
      continue
    }

    const compact = compactHeader(tree, statement)
    if (compact === undefined) {
      continue
    }

    const start = statement.getStart(tree)
    headers.add(tree.getLineAndCharacterOfPosition(start).line + 1)
    const before = result.slice(0, start)
    const after = result.slice(statement.body.getStart(tree))
    result = before + compact + after
  }

  return result
}

export function executableLengthProblems(source: string): string[] {
  const erased = stripTypeScriptTypes(lengthView(source), { mode: 'strip' })
  const linter = new Linter()
  const messages = linter.verify(
    erased,
    {
      languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
      rules: {
        [FUNCTION_RULE]: [
          'error',
          {
            max: MAX_LINES,
            skipBlankLines: true,
            skipComments: true,
            IIFEs: true,
          },
        ],
      },
    },
    { allowInlineConfig: false },
  )

  return messages.map(({ message }) => message)
}

const sources = new Map<string, string>()

export function lengthBlocks(source: string, filename: string): string[] {
  sources.set(filename, source)

  return [source]
}

export function lengthMessages(
  reports: Linter.LintMessage[][],
  filename: string,
): Linter.LintMessage[] {
  const source = sources.get(filename)
  sources.delete(filename)
  const [original] = reports
  if (!original || reports.length !== 1) {
    throw new Error('Expected one ESLint report')
  }

  if (!source || original.some((message) => message.fatal)) {
    return original
  }

  const lengths = original.filter((message) => message.ruleId === FUNCTION_RULE)
  if (lengths.length === 0 || !WRAPPED.test(source)) {
    return original
  }

  const limit = 'Maximum allowed is ' + MAX_LINES + '.'
  if (lengths.some((message) => !message.message.endsWith(limit))) {
    return original
  }

  const headers = new Set<number>()
  const normalized = lengthView(source, headers)
  if (
    normalized === source ||
    executableLengthProblems(normalized).length !== 0
  ) {
    return original
  }

  return original.filter(
    (message) => message.ruleId !== FUNCTION_RULE || !headers.has(message.line),
  )
}

export const typedFunctionLength: Linter.Processor<string> = {
  preprocess: lengthBlocks,
  postprocess: lengthMessages,
  supportsAutofix: true,
}
