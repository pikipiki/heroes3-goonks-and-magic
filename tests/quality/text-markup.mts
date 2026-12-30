import typescriptParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { existsSync } from 'node:fs'
import { countedFiles, reportCounts } from './browser-signals.mjs'

import { repository } from './git-quality.mjs'

import type { Rule } from 'eslint'

export const markupBaseline = 'tests/quality/text-markup-baseline.json'
const interfaceSource = /(?<!\.d)\.(?:mjs|jsx|mts|tsx)$/u
const typedSource = '**/*.{mts,tsx}'
const bundledPackage = /-runtime\.mjs$/u
const textWriters =
  '/^(?:renderMarkup|(?:inner|outer)HTML|insertAdjacentHTML|dangerouslySetInnerHTML|createContextualFragment|setHTMLUnsafe)$/u'
const linter = new Linter()

const textMarkup: Rule.RuleModule = {
  meta: { type: 'problem', schema: [], messages: { markup: 'Text markup' } },
  create: (context: Rule.RuleContext): Rule.RuleListener => ({
    [`:matches(Identifier, JSXIdentifier)[name=${textWriters}]`]: (
      node: Rule.NodeParentExtension & Rule.Node,
    ): void => {
      if (!/^(?:Im|Ex)portSpecifier$/u.test(node.parent.type))
        context.report({ node, messageId: 'markup' })
    },
  }),
}

export function countTextMarkup(source: string, filePath: string): number {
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

const typedOrigin = (file: string): string =>
  file.replace(/^web\//u, 'src/browser/').replace(/\.mjs$/u, '.mts')

const isWrittenByHand = (file: string): boolean =>
  !bundledPackage.test(file) && !existsSync(repository + typedOrigin(file))

const countHandwritten = (source: string, file: string): number =>
  isWrittenByHand(file) ? countTextMarkup(source, file) : 0

export const currentTextMarkup = (): Record<string, number> => ({
  ...countedFiles('src', countTextMarkup, interfaceSource),
  ...countedFiles('web', countHandwritten, interfaceSource),
})

export const reportTextMarkup = (
  options: readonly string[],
  base?: string,
): number =>
  reportCounts(
    {
      baseline: markupBaseline,
      label: 'text markup writers',
      current: currentTextMarkup(),
    },
    options,
    base,
  )
