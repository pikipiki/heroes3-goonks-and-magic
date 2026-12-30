import { Linter } from 'eslint'
import typescriptParser from '@typescript-eslint/parser'
import { countMigratedFiles, reportCounts } from './browser-signals.mjs'

import type { Rule } from 'eslint'

export const scriptBaseline = 'tests/quality/page-script-baseline.json'
const inlineScript = /<script\b(?![^>]*\bsrc\s*=)[^>]*>/giu
const pageAccess =
  /\b(?:document|setTimeout|setInterval|dispatchEvent|getComputedStyle|getBoundingClientRect|elementFromPoint|(?:query|get)(?:Selector|Element)\w*)\b|\.click\(/gu
const linter = new Linter()

const occurrences = (text: string): number =>
  [inlineScript, pageAccess].reduce(
    (total, pattern) => total + (text.match(pattern)?.length ?? 0),
    0,
  )

const embeddedCode: Rule.RuleModule = {
  meta: { type: 'problem', schema: [], messages: { script: 'Page script' } },
  create(context: Rule.RuleContext): Rule.RuleListener {
    const report = (node: Rule.Node, text: string): void => {
      for (let index = occurrences(text); index > 0; index -= 1)
        context.report({ node, messageId: 'script' })
    }
    return {
      Literal(node): void {
        if (typeof node.value === 'string') report(node, node.value)
      },
      TemplateElement(node): void {
        report(node, node.value.cooked ?? node.value.raw)
      },
    }
  },
}

export function countPageScripts(source: string, filePath: string): number {
  const messages = linter.verify(
    source,
    [
      {
        files: ['**/*.{js,mjs,mts}'],
        languageOptions: filePath.endsWith('.mts')
          ? { parser: typescriptParser }
          : {},
        plugins: { page: { rules: { scripts: embeddedCode } } },
        linterOptions: { noInlineConfig: true },
        rules: { 'page/scripts': 'error' },
      },
    ],
    filePath,
  )
  const broken = messages.find(({ fatal }) => fatal)
  if (broken) throw new Error(`${filePath}: ${broken.message}`)
  return messages.filter(({ ruleId }) => ruleId).length
}

export const currentPageScripts = (base?: string): Record<string, number> =>
  countMigratedFiles('work/browser-tests', countPageScripts, base)

export const reportPageScripts = (
  options: readonly string[],
  base?: string,
): number =>
  reportCounts(
    {
      baseline: scriptBaseline,
      label: 'page script accesses',
      current: currentPageScripts(base),
    },
    options,
    base,
  )
