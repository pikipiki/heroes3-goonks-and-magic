import typescriptParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { existsSync } from 'node:fs'
import { countedFiles, reportCounts } from './browser-signals.mjs'
import { repository } from './git-quality.mjs'

export const markupBaseline = 'tests/quality/text-markup-baseline.json'
const interfaceSource = /(?<!\.d)\.(?:mjs|jsx|mts|tsx)$/u
const typedSource = '**/*.{mts,tsx}'
const bundledPackage = /-runtime\.mjs$/u
const textWriters =
  '/^(?:renderMarkup|(?:inner|outer)HTML|insertAdjacentHTML|dangerouslySetInnerHTML|createContextualFragment|setHTMLUnsafe)$/u'
const linter = new Linter()

const textMarkup = {
  meta: { type: 'problem', schema: [], messages: { markup: 'Text markup' } },
  create: (context) => ({
    [`:matches(Identifier, JSXIdentifier)[name=${textWriters}]`]: (node) => {
      if (!/^(?:Im|Ex)portSpecifier$/u.test(node.parent.type))
        context.report({ node, messageId: 'markup' })
    },
  }),
}

export function countTextMarkup(source, filePath) {
  const messages = linter.verify(
    source,
    [
      {
        files: ['**/*.{mjs,jsx,mts,tsx}'],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { markup: { rules: { text: textMarkup } } },
        linterOptions: { noInlineConfig: true },
        rules: { 'markup/text': 'error' },
      },
      { files: [typedSource], languageOptions: { parser: typescriptParser } },
    ],
    filePath,
  )
  const broken = messages.find(({ fatal }) => fatal)
  if (broken) throw new Error(`${filePath}: ${broken.message}`)
  return messages.filter(({ ruleId }) => ruleId).length
}

const typedOrigin = (file) =>
  file.replace(/^web\//u, 'src/browser/').replace(/\.mjs$/u, '.mts')

const isWrittenByHand = (file) =>
  !bundledPackage.test(file) && !existsSync(repository + typedOrigin(file))

const countHandwritten = (source, file) =>
  isWrittenByHand(file) ? countTextMarkup(source, file) : 0

export const currentTextMarkup = () => ({
  ...countedFiles('src', countTextMarkup, interfaceSource),
  ...countedFiles('web', countHandwritten, interfaceSource),
})

export const reportTextMarkup = (options, base) =>
  reportCounts(
    {
      baseline: markupBaseline,
      label: 'text markup writers',
      current: currentTextMarkup(),
    },
    options,
    base,
  )
