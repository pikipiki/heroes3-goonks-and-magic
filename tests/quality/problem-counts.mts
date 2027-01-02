import { TSESLint } from '@typescript-eslint/utils'
import { countedFiles } from './browser-signals.mts'

export type CheckSource = (source: string, filePath: string) => string[]

const linter = new TSESLint.Linter()

export function lintMessages(
  configuration: TSESLint.FlatConfig.ConfigArray,
  source: string,
  filePath: string,
): TSESLint.Linter.LintMessage[] {
  const messages = linter.verify(source, configuration, filePath)
  const broken = messages.find(({ fatal }) => fatal)

  if (broken) {
    throw new Error(`${filePath}: ${broken.message}`)
  }

  return messages
}

export function countDirectory(
  check: CheckSource,
  directory: string,
  pattern: RegExp,
): Map<string, number> {
  const counts = new Map<string, number>()

  function countRules(source: string, file: string): number {
    const rules = check(source, file)

    for (const rule of rules) {
      const name = `${file} ${rule}`

      counts.set(name, (counts.get(name) ?? 0) + 1)
    }

    return rules.length
  }

  countedFiles(directory, countRules, pattern)

  return counts
}
