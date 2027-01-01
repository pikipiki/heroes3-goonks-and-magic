import typescriptPlugin from '@typescript-eslint/eslint-plugin'
import typescriptParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { countedFiles, reportCounts } from './browser-signals.mjs'
import {
  constantNames,
  functionNames,
  groupedTypeImports,
  hookNames,
} from './naming-rules.mts'
import { writtenWords } from './written-words.mts'

export const writingBaseline = 'tests/quality/writing-rule-baseline.json'
const typedSource = /(?<!\.d|\.test|\.stories)\.(?:mts|tsx?)$/u
const linter = new Linter()

const configuration = [
  {
    files: ['**/*.{mts,ts,tsx}'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    linterOptions: { noInlineConfig: true },
    plugins: {
      '@typescript-eslint': typescriptPlugin,
      goonk: {
        rules: {
          constantNames,
          functionNames,
          groupedTypeImports,
          hookNames,
          writtenWords,
        },
      },
    },
    rules: {
      curly: ['error', 'all'],
      'goonk/constantNames': 'error',
      'goonk/functionNames': 'error',
      'goonk/groupedTypeImports': 'error',
      'goonk/hookNames': 'error',
      'goonk/writtenWords': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'separate-type-imports' },
      ],
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
      ],
    },
  },
  { files: ['tests/**'], rules: { 'goonk/writtenWords': 'off' } },
]

export function writingProblems(source, filePath) {
  const messages = linter.verify(source, configuration, filePath)
  const broken = messages.find(({ fatal }) => fatal)
  if (broken) throw new Error(`${filePath}: ${broken.message}`)
  return messages.filter(({ ruleId }) => ruleId)
}

function countByRule(source, filePath) {
  const counts = new Map()
  for (const { ruleId } of writingProblems(source, filePath))
    counts.set(ruleId, (counts.get(ruleId) ?? 0) + 1)
  return counts
}

const writtenFolders = ['src', 'tests/quality']

export const currentWritingProblems = () =>
  Object.fromEntries(
    writtenFolders
      .flatMap((folder) =>
        Object.entries(
          countedFiles(
            folder,
            (source, file) => {
              const counts = countByRule(source, file)
              return counts.size ? counts : 0
            },
            typedSource,
          ),
        ),
      )
      .flatMap(([file, counts]) =>
        [...counts].map(([rule, count]) => [`${file} ${rule}`, count]),
      ),
  )

export function inheritedWritingRules(source, filePath) {
  const relevantFolder = writtenFolders.some((folder) =>
    filePath.startsWith(folder + '/'),
  )
  if (!typedSource.test(filePath) || !relevantFolder) return []

  return writingProblems(source, filePath).map(({ ruleId }) => ruleId)
}

export const reportWritingRules = (options, base) =>
  reportCounts(
    {
      baseline: writingBaseline,
      label: 'writing rule problems',
      current: currentWritingProblems(),
      inheritedRules: inheritedWritingRules,
    },
    options,
    base,
  )
