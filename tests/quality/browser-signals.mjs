import { Linter } from 'eslint'
import { readFileSync, writeFileSync } from 'node:fs'
import { git, repository } from './git-quality.mjs'
import { restrictIdentifier } from './restrict-identifier.mjs'

import { verifiedLegacyRename } from './legacy-format-renames.mts'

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

export function signalProblems(
  current,
  reference,
  previous,
  label = 'browser signals',
) {
  const problems = []
  for (const file of new Set([
    ...Object.keys(current),
    ...Object.keys(reference),
  ])) {
    const count = current[file] ?? 0
    const allowed = reference[file] ?? 0
    if (count > allowed)
      problems.push(`${file}: ${count} ${label}, ${allowed} allowed`)
    if (count < allowed)
      problems.push(`${file}: lower the reference from ${allowed} to ${count}`)
    if (previous && allowed > (previous[file] ?? 0))
      problems.push(`${file}: the reference may only decrease`)
  }
  return problems
}

export function countedFiles(directory, count, pattern = /\.m?js$/u) {
  const files = git(['ls-files', '-z', '--', directory])
    .split('\0')
    .filter((file) => pattern.test(file))
  const counts = files.map((file) => [
    file,
    count(readFileSync(repository + file, 'utf8'), file),
  ])
  return Object.fromEntries(counts.filter(([, total]) => total))
}

export const currentSignals = () => countedFiles('tests/quality', countSignals)

const readReference = (baseline) =>
  JSON.parse(readFileSync(repository + baseline, 'utf8'))

function previousReference(baseline, base) {
  if (!base || /^0+$/u.test(base)) return undefined
  if (!git(['ls-tree', '--name-only', base, '--', baseline])) return undefined
  return JSON.parse(git(['show', `${base}:${baseline}`]))
}

function lowerReference(baseline, current) {
  const lowered = Object.entries(readReference(baseline))
    .map(([file, count]) => [file, Math.min(count, current[file] ?? 0)])
    .filter(([, count]) => count)
  writeFileSync(
    repository + baseline,
    JSON.stringify(Object.fromEntries(lowered), null, 2) + '\n',
  )
}

function historicalReference(reference, previous, base) {
  if (!previous) return undefined
  const historical = { ...previous }
  for (const [key, count] of Object.entries(reference)) {
    if (count <= (historical[key] ?? 0)) continue
    const [, file] = /^(.+\.mts)(?= |$)/u.exec(key) ?? []
    if (!file) continue
    const original = verifiedLegacyRename(file, base, [base, 'HEAD'])
    if (original === undefined) continue
    const previousKey = original + key.slice(file.length)
    if (!reference[previousKey]) historical[key] = previous[previousKey] ?? 0
  }
  return historical
}

export function reportCounts({ baseline, label, current }, options, base) {
  if (options.includes('--prune-suppressions'))
    lowerReference(baseline, current)
  const reference = readReference(baseline)
  const previous = previousReference(baseline, base)
  const historical = historicalReference(reference, previous, base)
  const problems = signalProblems(current, reference, historical, label)
  for (const problem of problems) console.error(problem)
  return Number(problems.length > 0)
}

export const reportBrowserSignals = (options, base) =>
  reportCounts(
    { baseline: signalBaseline, current: currentSignals() },
    options,
    base,
  )
