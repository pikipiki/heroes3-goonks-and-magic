import { Linter } from 'eslint'
import typescriptParser from '@typescript-eslint/parser'
import { readFileSync, writeFileSync } from 'node:fs'
import { git, repository } from './git-quality.mjs'
import { inheritedStyleBaseline } from './migration-style.mts'
import { restrictIdentifier } from './restrict-identifier.mjs'
import {
  priorBaselineKeys,
  verifiedMigrationRenames,
} from './migration-renames.mts'

export const signalBaseline = 'tests/quality/browser-signal-baseline.json'
const migrationRegistry = 'docs/typescript-migration/inventory-current.json'
const signalModule = /(?:^|\/)browser-signal-fixtures\.m[jt]s$/u
const lintedTest = /\.dom\.test\.m[jt]s$/u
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
        files: ['**/*.{js,mjs,mts}'],
        languageOptions: filePath.endsWith('.mts')
          ? { parser: typescriptParser }
          : {},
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

function typedSuites(registry, directory) {
  const suites = new Set()
  for (const [file, { javascriptPredecessor }] of Object.entries(registry)) {
    const predecessor = file.replace(/\.mts$/u, '.mjs')
    const migrated = file.startsWith(directory + '/') && file.endsWith('.mts')
    if (migrated && javascriptPredecessor === predecessor) suites.add(file)
  }
  return suites
}

export function countMigratedFiles(directory, count, base) {
  const registry = JSON.parse(
    readFileSync(repository + migrationRegistry, 'utf8'),
  )
  const migrated = typedSuites(registry, directory)
  const counted = countedFiles(directory, count)
  const previous = previousReference(migrationRegistry, base)
  if (previous) {
    const registeredBefore = typedSuites(previous, directory)
    const tracked = new Set(
      git(['ls-files', '-z', '--', directory]).split('\0'),
    )
    for (const file of registeredBefore) {
      if (tracked.has(file) && !migrated.has(file)) {
        throw new Error(
          'Missing browser signal coverage of migrated test ' + file,
        )
      }
    }
  }
  for (const file of migrated) {
    const total = count(readFileSync(repository + file, 'utf8'), file)
    if (total) counted[file] = total
  }
  return counted
}

export const currentSignals = (base) =>
  countMigratedFiles('tests/quality', countSignals, base)

const readReference = (baseline) =>
  JSON.parse(readFileSync(repository + baseline, 'utf8'))

function previousReference(baseline, base, inheritedRules, renames) {
  if (!base || /^0+$/u.test(base)) return undefined
  if (!git(['ls-tree', '--name-only', base, '--', baseline])) return undefined
  const reference = JSON.parse(git(['show', `${base}:${baseline}`]))
  const moves = renames ?? verifiedMigrationRenames(base)
  let projected = priorBaselineKeys(reference, moves)
  if (inheritedRules) {
    for (const [target, original] of moves) {
      if (!target.endsWith('.mts')) continue
      const source = git(['show', `${base}:${original}`])
      const diagnostics = inheritedRules(source, target)
      projected = inheritedStyleBaseline(projected, target, diagnostics)
    }
  }

  return projected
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

function transferStyleReference(baseline, current, previous, renames) {
  const styleMoves = [...renames].filter(([target]) => target.endsWith('.mts'))
  const sources = new Set(styleMoves.map(([, original]) => original))
  const targets = new Set(styleMoves.map(([target]) => target))
  const migrated = Object.entries(current).filter(([key]) =>
    targets.has(key.split(' ')[0]),
  )
  if (migrated.some(([key, count]) => count > (previous[key] ?? 0))) return

  const entries = Object.entries(readReference(baseline)).filter(
    ([key]) =>
      !sources.has(key.split(' ')[0]) && !targets.has(key.split(' ')[0]),
  )
  const updated =
    JSON.stringify(Object.fromEntries(entries.concat(migrated)), null, 2) + '\n'
  if (updated !== readFileSync(repository + baseline, 'utf8')) {
    writeFileSync(repository + baseline, updated)
  }
}

export function reportCounts(settings, options, base) {
  const { baseline, label, current, inheritedRules } = settings
  const transfer =
    inheritedRules && options.includes('--transfer-migration-style')
  const canTransfer = transfer && base
  const renames = canTransfer ? verifiedMigrationRenames(base) : undefined
  const previous = previousReference(baseline, base, inheritedRules, renames)
  if (transfer) {
    if (!renames || !previous)
      throw new Error('QUALITY_BASE is required to transfer inherited style')
    transferStyleReference(baseline, current, previous, renames)
  }
  if (options.includes('--prune-suppressions'))
    lowerReference(baseline, current)
  const problems = signalProblems(
    current,
    readReference(baseline),
    previous,
    label,
  )
  for (const problem of problems) console.error(problem)
  return Number(problems.length > 0)
}

export const reportBrowserSignals = (options, base) =>
  reportCounts(
    { baseline: signalBaseline, current: currentSignals(base) },
    options,
    base,
  )
