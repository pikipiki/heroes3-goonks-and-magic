import typescriptParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { countedFiles, reportCounts } from './browser-signals.mjs'

export const valueBaseline = 'tests/quality/hard-coded-value-baseline.json'
const typedSource = /(?<!\.d)\.mts$/u
const plainNumbers = new Set([0, 1, 2])
const webAddress = /https?:\/\/(?!www\.w3\.org\/)/u
const functionType =
  /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/u
const linter = new Linter()

const isHardCoded = (value) =>
  typeof value === 'number'
    ? !plainNumbers.has(value)
    : typeof value === 'string' && webAddress.test(value)

const isNamedConstant = (ancestors) =>
  ancestors.some(({ kind }) => kind === 'const') &&
  !ancestors.some(({ type }) => functionType.test(type))

const namedValues = {
  meta: { type: 'problem', schema: [], messages: { value: 'Name this value' } },
  create(context) {
    const check = (node, value) => {
      if (!isHardCoded(value)) return
      const ancestors = context.sourceCode.getAncestors(node)
      if (ancestors.some(({ type }) => type === 'TSLiteralType')) return
      if (!isNamedConstant(ancestors))
        context.report({ node, messageId: 'value' })
    }
    return {
      Literal: (node) => check(node, node.value),
      TemplateElement: (node) => check(node, node.value.raw),
    }
  },
}

export function countHardCodedValues(source, filePath) {
  const messages = linter.verify(
    source,
    [
      {
        files: ['**/*.mts'],
        languageOptions: { parser: typescriptParser },
        plugins: { values: { rules: { named: namedValues } } },
        linterOptions: { noInlineConfig: true },
        rules: { 'values/named': 'error' },
      },
    ],
    filePath,
  )
  const broken = messages.find(({ fatal }) => fatal)
  if (broken) throw new Error(`${filePath}: ${broken.message}`)
  return messages.filter(({ ruleId }) => ruleId).length
}

export const currentHardCodedValues = () =>
  countedFiles('src', countHardCodedValues, typedSource)

export const reportHardCodedValues = (options, base) =>
  reportCounts(
    {
      baseline: valueBaseline,
      label: 'hard-coded values',
      current: currentHardCodedValues(),
    },
    options,
    base,
  )
