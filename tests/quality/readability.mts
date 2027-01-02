import typescriptParser from '@typescript-eslint/parser'
import { reportCounts } from './browser-signals.mts'
import { namedConditions } from './condition-rules.mts'
import { filledProps } from './empty-prop-rules.mts'
import { outerFunctions } from './nested-function-rules.mts'
import { countDirectory, lintMessages } from './problem-counts.mts'
import {
  explicitPredicates,
  namedSteps,
  setMembership,
} from './readability-rules.mts'
import { plainReturnedObjects, simpleReturns } from './return-rules.mts'
import { typesInOwnFile } from './type-file-rules.mts'
import type { TSESLint } from '@typescript-eslint/utils'

export const READABILITY_BASELINE = 'tests/quality/readability-baseline.json'
const WRITTEN_SOURCE = /(?<!\.d)\.(?:[cm]?js|jsx|mts|tsx?)$/u
const WRITTEN_DIRECTORIES = ['src', 'scripts', 'tests', 'work/browser-tests']
const MOST_NESTED_CALLBACKS = 2

const configuration: TSESLint.FlatConfig.ConfigArray = [
  {
    files: ['**/*.{js,cjs,mjs,jsx,mts,ts,tsx}'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    linterOptions: { noInlineConfig: true },
    plugins: {
      goonk: {
        rules: {
          explicitPredicates,
          filledProps,
          namedConditions,
          namedSteps,
          outerFunctions,
          plainReturnedObjects,
          setMembership,
          simpleReturns,
          typesInOwnFile,
        },
      },
    },
    rules: {
      'goonk/explicitPredicates': 'error',
      'goonk/filledProps': 'error',
      'goonk/namedConditions': 'error',
      'goonk/namedSteps': 'error',
      'goonk/plainReturnedObjects': 'error',
      'goonk/setMembership': 'error',
      'goonk/simpleReturns': 'error',
      'goonk/typesInOwnFile': 'error',
      'no-implicit-coercion': 'error',
    },
  },
  {
    files: ['src/**/*', 'scripts/**/*'],
    ignores: ['**/*.test.*', '**/*.stories.*'],
    rules: {
      'goonk/outerFunctions': 'error',
      'max-nested-callbacks': ['error', MOST_NESTED_CALLBACKS],
    },
  },
]

export function readabilityMessages(
  source: string,
  filePath: string,
): TSESLint.Linter.LintMessage[] {
  return lintMessages(configuration, source, filePath)
}

export function readabilityProblems(
  source: string,
  filePath: string,
): string[] {
  return readabilityMessages(source, filePath).map(({ ruleId }) =>
    String(ruleId),
  )
}

export function currentReadabilityProblems(): Record<string, number> {
  const counts = WRITTEN_DIRECTORIES.flatMap((directory) => [
    ...countDirectory(readabilityProblems, directory, WRITTEN_SOURCE),
  ])

  return Object.fromEntries(counts)
}

export function inheritedReadabilityRules(
  source: string,
  filePath: string,
): string[] {
  const relevant = WRITTEN_DIRECTORIES.some((directory) =>
    filePath.startsWith(directory + '/'),
  )

  return relevant ? readabilityProblems(source, filePath) : []
}

export function reportReadability(
  options: readonly string[],
  base: string | undefined,
): number {
  return reportCounts(
    {
      baseline: READABILITY_BASELINE,
      label: 'readability problems',
      current: currentReadabilityProblems(),
      inheritedRules: inheritedReadabilityRules,
    },
    options,
    base,
  )
}
