import typescriptParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { blankLines } from './blank-lines.mjs'
import { countedFiles, reportCounts } from './browser-signals.mjs'
import {
  namedFunctions,
  onlyTypes,
  typesBesideComponent,
} from './structure-rules.mjs'

export const structureBaseline = 'tests/quality/code-structure-baseline.json'
const typedSource = /(?<!\.d)\.(?:mts|tsx?)$/u
const testSource = /\.test\.mjs$/u
const linter = new Linter()

const shortBinding = {
  selector:
    'ObjectPattern > Property[shorthand=true] > Identifier.value[name=/^.{1,3}$/u]',
  message: 'Give the destructured value a name of at least four letters',
}

const configuration = [
  {
    files: ['**/*.{mjs,mts,ts,tsx}'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    linterOptions: { noInlineConfig: true },
    plugins: {
      goonk: {
        rules: { blankLines, namedFunctions, onlyTypes, typesBesideComponent },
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
      'no-restricted-syntax': ['error', shortBinding],
    },
  },
  {
    files: ['**/*.test.{mjs,ts,tsx}'],
    rules: { 'goonk/blankLines': ['error', 'test'] },
  },
]

export function structureProblems(source, filePath) {
  const messages = linter.verify(source, configuration, filePath)
  const broken = messages.find(({ fatal }) => fatal)
  if (broken) throw new Error(`${filePath}: ${broken.message}`)

  return messages.map(({ ruleId }) => ruleId)
}

function countRules(source, file) {
  const rules = Map.groupBy(structureProblems(source, file), (rule) => rule)

  return rules.size ? rules : 0
}

function countDirectory(directory, pattern) {
  return Object.entries(countedFiles(directory, countRules, pattern)).flatMap(
    ([file, rules]) =>
      [...rules].map(([rule, { length }]) => [`${file} ${rule}`, length]),
  )
}

export function currentStructureProblems() {
  return Object.fromEntries([
    ...countDirectory('src', typedSource),
    ...countDirectory('tests/quality', testSource),
  ])
}

export function reportCodeStructure(options, base) {
  return reportCounts(
    {
      baseline: structureBaseline,
      label: 'code structure problems',
      current: currentStructureProblems(),
    },
    options,
    base,
  )
}
