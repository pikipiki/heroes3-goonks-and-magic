import typescriptParser from '@typescript-eslint/parser'
import { TSESLint } from '@typescript-eslint/utils'
import { blankLines } from './blank-lines.mts'
import { countedFiles, reportCounts } from './browser-signals.mjs'
import {
  directQueries,
  namedFunctions,
  onlyTypes,
  typesBesideComponent,
} from './structure-rules.mts'

export const STRUCTURE_BASELINE = 'tests/quality/code-structure-baseline.json'
const TYPED_SOURCE = /(?<!\.d)\.(?:mts|tsx?)$/u
const TEST_SOURCE = /(?:(?<!\.d)\.mts|\.test\.mjs)$/u
const linter = new TSESLint.Linter()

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

export function structureProblems(source: string, filePath: string): string[] {
  const messages = linter.verify(source, configuration, filePath)
  const broken = messages.find(({ fatal }) => fatal)

  if (broken) {
    throw new Error(`${filePath}: ${broken.message}`)
  }

  return messages.map(({ ruleId }) => String(ruleId))
}

function countDirectory(
  directory: string,
  pattern: RegExp,
): Map<string, number> {
  const counts = new Map<string, number>()

  function countRules(source: string, file: string): number {
    const rules = structureProblems(source, file)

    for (const rule of rules) {
      const name = `${file} ${rule}`

      counts.set(name, (counts.get(name) ?? 0) + 1)
    }

    return rules.length
  }

  countedFiles(directory, countRules, pattern)

  return counts
}

export function currentStructureProblems(): Record<string, number> {
  return Object.fromEntries([
    ...countDirectory('src', TYPED_SOURCE),
    ...countDirectory('tests/quality', TEST_SOURCE),
  ])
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
    },
    options,
    base,
  )
}
