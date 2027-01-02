import typescriptParser from '@typescript-eslint/parser'
import { blankLines } from './blank-lines.mts'
import { reportCounts } from './browser-signals.mts'
import { countDirectory, lintMessages } from './problem-counts.mts'
import {
  directQueries,
  namedFunctions,
  onlyTypes,
  typesBesideComponent,
} from './structure-rules.mts'
import type { TSESLint } from '@typescript-eslint/utils'

export const STRUCTURE_BASELINE = 'tests/quality/code-structure-baseline.json'
const TYPED_SOURCE = /(?<!\.d)\.(?:mts|tsx?)$/u
const TEST_SOURCE = /(?:(?<!\.d)\.mts|\.test\.mjs)$/u

const SHORT_BINDING = {
  selector:
    'ObjectPattern > Property[shorthand=true] > Identifier.value[name=/^.{1,3}$/u]',
  message: 'Give the destructured value a name of at least four letters',
}

const configuration: TSESLint.FlatConfig.ConfigArray = [
  {
    files: ['**/*.{mjs,mts,ts,tsx}'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    linterOptions: { noInlineConfig: true },
    plugins: {
      goonk: {
        rules: {
          blankLines,
          directQueries,
          namedFunctions,
          onlyTypes,
          typesBesideComponent,
        },
      },
    },
    rules: { 'goonk/blankLines': 'error' },
  },
  {
    files: ['**/*.{mts,ts,tsx}'],
    rules: {
      'func-style': ['error', 'declaration', { allowTypeAnnotation: true }],
      'goonk/namedFunctions': 'error',
      'goonk/onlyTypes': 'error',
      'goonk/typesBesideComponent': 'error',
      'id-denylist': ['error', 'data', 'info', 'item', 'stuff', 'temp'],
      'id-length': ['error', { min: 4, properties: 'never' }],
      'no-restricted-syntax': ['error', SHORT_BINDING],
    },
  },
  {
    files: ['**/*.test.{mjs,mts,ts,tsx}'],
    rules: {
      'goonk/blankLines': ['error', 'test'],
      'goonk/directQueries': 'error',
    },
  },
]

export function structureMessages(
  source: string,
  filePath: string,
): TSESLint.Linter.LintMessage[] {
  return lintMessages(configuration, source, filePath)
}

export function structureProblems(source: string, filePath: string): string[] {
  return structureMessages(source, filePath).map(({ ruleId }) => String(ruleId))
}

export function currentStructureProblems(): Record<string, number> {
  const sources = countDirectory(structureProblems, 'src', TYPED_SOURCE)
  const tests = countDirectory(structureProblems, 'tests/quality', TEST_SOURCE)
  const counts = [...sources, ...tests]

  return Object.fromEntries(counts)
}

export function inheritedStructureRules(
  source: string,
  filePath: string,
): string[] {
  const relevant = /^(?:src|tests\/quality)\//u.test(filePath)

  return relevant ? structureProblems(source, filePath) : []
}

export function reportCodeStructure(
  options: readonly string[],
  base: string | undefined,
): number {
  return reportCounts(
    {
      baseline: STRUCTURE_BASELINE,
      label: 'code structure problems',
      current: currentStructureProblems(),
      inheritedRules: inheritedStructureRules,
    },
    options,
    base,
  )
}
