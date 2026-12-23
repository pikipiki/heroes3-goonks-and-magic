import { Linter } from 'eslint'
import { countedFiles, reportCounts } from './browser-signals.mjs'

export const scriptBaseline = 'tests/quality/page-script-baseline.json'
const inlineScript = /<script\b(?![^>]*\bsrc\s*=)[^>]*>/giu
const pageAccess =
  /\b(?:document|setTimeout|setInterval|dispatchEvent|getComputedStyle|getBoundingClientRect|elementFromPoint|(?:query|get)(?:Selector|Element)\w*)\b|\.click\(/gu
const linter = new Linter()

const occurrences = (text) =>
  [inlineScript, pageAccess].reduce(
    (total, pattern) => total + (text.match(pattern)?.length ?? 0),
    0,
  )

const embeddedCode = {
  meta: { type: 'problem', schema: [], messages: { script: 'Page script' } },
  create(context) {
    const report = (node, text) => {
      for (let index = occurrences(text); index > 0; index -= 1)
        context.report({ node, messageId: 'script' })
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') report(node, node.value)
      },
      TemplateElement(node) {
        report(node, node.value.cooked ?? node.value.raw)
      },
    }
  },
}

export function countPageScripts(source, filePath) {
  const messages = linter.verify(
    source,
    [
      {
        files: ['**/*.{js,mjs}'],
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

export const currentPageScripts = () =>
  countedFiles('work/browser-tests', countPageScripts)

export const reportPageScripts = (options, base) =>
  reportCounts(
    {
      baseline: scriptBaseline,
      label: 'page script accesses',
      current: currentPageScripts(),
    },
    options,
    base,
  )
