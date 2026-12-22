import { Linter } from 'eslint'
import { readFileSync, writeFileSync } from 'node:fs'
import { git, repository } from './git-quality.mjs'
import { restrictIdentifier } from './restrict-identifier.mjs'

export const signalBaseline = 'tests/quality/browser-signal-baseline.json'
const signalModule = /(?:^|\/)browser-signal-fixtures\.mjs$/u
const lintedTest = /\.dom\.test\.mjs$/u
const linter = new Linter()

const signalCalls = {
  meta: { type: 'problem', schema: [], messages: { signal: 'Browser signal' } },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (!signalModule.test(node.source.value)) return
        for (const variable of context.sourceCode.getDeclaredVariables(node)) {
          for (const { identifier } of variable.references)
            context.report({ node: identifier, messageId: 'signal' })
        }
      },
      ':matches(ExportNamedDeclaration, ExportAllDeclaration)[source]'(node) {
        if (signalModule.test(node.source.value))
          context.report({ node, messageId: 'signal' })
      },
      'ImportExpression[source.type="Literal"]'(node) {
        if (signalModule.test(node.source.value))
          context.report({ node, messageId: 'signal' })
      },
    }
  },
}

const plugin = {
  rules: {
    dispatch: restrictIdentifier(
      ['dispatchEvent', 'fireEvent'],
      'Synthetic event',
    ),
    calls: signalCalls,
  },
}

export function countSignals(source, filePath) {
  const messages = linter.verify(
    source,
    [
      {
        files: ['**/*.{js,mjs}'],
        plugins: { signals: plugin },
        linterOptions: { noInlineConfig: true },
        rules: {
          'signals/calls': 'error',
          'signals/dispatch': lintedTest.test(filePath) ? 'off' : 'error',
        },
      },
    ],
    filePath,
  )
  const broken = messages.find(({ fatal }) => fatal)
  if (broken) throw new Error(`${filePath}: ${broken.message}`)
  return messages.filter(({ ruleId }) => ruleId).length
}

export function signalProblems(current, reference, previous) {
  const problems = []
  for (const file of new Set([
    ...Object.keys(current),
    ...Object.keys(reference),
  ])) {
    const count = current[file] ?? 0
    const allowed = reference[file] ?? 0
    if (count > allowed)
      problems.push(`${file}: ${count} browser signals, ${allowed} allowed`)
    if (count < allowed)
      problems.push(`${file}: lower the reference from ${allowed} to ${count}`)
    if (previous && allowed > (previous[file] ?? 0))
      problems.push(`${file}: the reference may only decrease`)
  }
  return problems
}

export function currentSignals() {
  const files = git(['ls-files', '-z', '--', 'tests/quality'])
    .split('\0')
    .filter((file) => /\.m?js$/u.test(file))
  const counts = files.map((file) => [
    file,
    countSignals(readFileSync(repository + file, 'utf8'), file),
  ])
  return Object.fromEntries(counts.filter(([, count]) => count))
}

const readReference = () =>
  JSON.parse(readFileSync(repository + signalBaseline, 'utf8'))

function previousSignals(base) {
  if (!base || /^0+$/u.test(base)) return undefined
  if (!git(['ls-tree', '--name-only', base, '--', signalBaseline]))
    return undefined
  return JSON.parse(git(['show', `${base}:${signalBaseline}`]))
}

function lowerReference(current) {
  const lowered = Object.entries(readReference())
    .map(([file, count]) => [file, Math.min(count, current[file] ?? 0)])
    .filter(([, count]) => count)
  writeFileSync(
    repository + signalBaseline,
    JSON.stringify(Object.fromEntries(lowered), null, 2) + '\n',
  )
}

export function reportBrowserSignals(options, base) {
  const current = currentSignals()
  if (options.includes('--prune-suppressions')) lowerReference(current)
  const problems = signalProblems(
    current,
    readReference(),
    previousSignals(base),
  )
  for (const problem of problems) console.error(problem)
  return Number(problems.length > 0)
}
