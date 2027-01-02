import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const repository = fileURLToPath(new URL('../..', import.meta.url))
export const sourceScopes = [
  'src',
  'web',
  'scripts',
  'tests',
  'work/browser-tests',
  'docs/design-prototypes',
  'prettier.config.mts',
]
export const lintable = /\.(?:[cm]?[jt]s|[jt]sx)$/u
export const timerRule = 'goonk/no-set-timeout'
export const fixedWaitRule = 'goonk/no-fixed-test-wait'
export const timerRules = [timerRule, fixedWaitRule]

export function isInteractionRule(rule) {
  return (
    rule.startsWith('testing-library/') ||
    rule.startsWith('playwright/') ||
    rule === 'goonk/no-browser-test-bypass' ||
    rule === 'goonk/no-dom-test-bypass' ||
    rule === 'goonk/no-unawaited-browser-action'
  )
}

export function isRatchetedRule(rule) {
  return timerRules.includes(rule) || isInteractionRule(rule)
}

export function isInteractionPolicyNew(base) {
  return !git([
    'ls-tree',
    '--name-only',
    base,
    '--',
    'tests/quality/test-interaction-policy.mjs',
  ]).trim()
}

const initialDiagnostics = new Map()
export async function initialRuleDebt(eslint, filePath, base, rule) {
  const key = `${base}:${filePath}`
  if (!initialDiagnostics.has(key)) {
    if (!git(['ls-tree', '--name-only', base, '--', filePath]).trim()) return 0
    const [result] = await eslint.lintText(git(['show', key]), { filePath })
    initialDiagnostics.set(key, result.messages)
  }
  return initialDiagnostics.get(key).filter(({ ruleId }) => ruleId === rule)
    .length
}

export async function initialFixedWaitDebt(eslint, filePath, base) {
  return initialRuleDebt(eslint, filePath, base, fixedWaitRule)
}

export function isFixedWaitRuleNew(base) {
  return !git([
    'ls-tree',
    '--name-only',
    base,
    '--',
    'tests/quality/no-fixed-test-wait.mjs',
    'tests/quality/no-fixed-test-wait.mts',
  ]).trim()
}
const nativeVisibilityRuleFiles = new Map([
  ['tests/quality/no-hidden-native-ui.mts', 'goonk/no-hidden-native-ui'],
  [
    'tests/quality/no-hidden-native-markup.mts',
    'goonk/no-hidden-native-markup',
  ],
  [
    'tests/quality/no-hidden-native-template.mts',
    'goonk/no-hidden-native-template',
  ],
])

export function git(args) {
  return execFileSync('git', args, {
    cwd: repository,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
}

export function newNativeVisibilityRules(base, staged = false) {
  const rulePaths = [...nativeVisibilityRuleFiles.keys()]
  const legacyPaths = rulePaths.map((file) => file.replace(/\.mts$/u, '.mjs'))
  const [status, file, ...additionalChanges] = git([
    'diff',
    ...(staged ? ['--cached'] : []),
    '--name-status',
    '--no-renames',
    '-z',
    base,
    '--',
    ...rulePaths,
    ...legacyPaths,
    'src',
    'web',
  ])
    .split('\0')
    .filter(Boolean)
  const rule = nativeVisibilityRuleFiles.get(file)
  if (status !== 'A' || !rule || additionalChanges.length) {
    return new Set()
  }

  const predecessor = file.replace(/\.mts$/u, '.mjs')
  const exists = git(['ls-tree', '--name-only', base, '--', predecessor]).trim()

  return new Set(exists ? [] : [rule])
}

export function changedSources(comparison) {
  return git([
    'diff',
    '--name-only',
    '--diff-filter=ACMT',
    '--no-renames',
    '-z',
    ...comparison,
    '--',
    ...sourceScopes,
  ])
    .split('\0')
    .filter(Boolean)
}

export async function newTimerDiagnostics(
  eslint,
  filePath,
  messages,
  base,
  staged = false,
  rule = timerRule,
) {
  if (!messages.length) return []

  const patch = git([
    'diff',
    '--no-ext-diff',
    '--no-textconv',
    '--no-color',
    '--inter-hunk-context=0',
    '--unified=0',
    ...(staged ? ['--cached'] : []),
    base,
    '--',
    filePath,
  ])
  const hunks = [
    ...patch.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gmu),
  ].map(
    ([, priorLine, priorLength = '1', currentLine, currentLength = '1']) => {
      const currentStart = Number(currentLine) + Number(currentLength === '0')
      const currentEnd = currentStart + Number(currentLength)
      const priorEnd =
        Number(priorLine) + Number(priorLength) + Number(priorLength === '0')
      return { currentStart, currentEnd, offset: priorEnd - currentEnd }
    },
  )

  function unchangedLine(line) {
    let offset = 0
    for (const hunk of hunks) {
      if (line < hunk.currentStart) break
      offset = hunk.offset
    }
    return line + offset
  }

  const [previous] = await eslint.lintText(
    git(['show', `${base}:${filePath}`]),
    { filePath },
  )
  const previousTimers = previous.messages.filter(
    ({ ruleId }) => ruleId === rule,
  )
  return messages.filter((message) => {
    const endLine = message.endLine ?? message.line
    const changedSpan = hunks.some(
      ({ currentStart, currentEnd }) =>
        currentStart <= endLine && currentEnd > message.line,
    )
    if (changedSpan) return true
    const firstLine = unchangedLine(message.line)
    const lastLine = unchangedLine(endLine)
    return !previousTimers.some(
      (prior) =>
        prior.line === firstLine &&
        prior.endLine === lastLine &&
        prior.column === message.column &&
        prior.endColumn === message.endColumn &&
        prior.endLine - prior.line === endLine - message.line,
    )
  })
}
