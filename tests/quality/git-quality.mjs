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
  'prettier.config.mjs',
]
export const lintable = /\.(?:[cm]?[jt]s|[jt]sx)$/u
export const timerRule = 'goonk/no-set-timeout'
export const fixedWaitRule = 'goonk/no-fixed-test-wait'
export const timerRules = [timerRule, fixedWaitRule]

export async function initialFixedWaitDebt(eslint, filePath, base) {
  if (!git(['ls-tree', '--name-only', base, '--', filePath]).trim()) return 0
  const [result] = await eslint.lintText(git(['show', `${base}:${filePath}`]), {
    filePath,
  })
  return result.messages.filter(({ ruleId }) => ruleId === fixedWaitRule).length
}

export function isFixedWaitRuleNew(base) {
  return !git([
    'ls-tree',
    '--name-only',
    base,
    '--',
    'tests/quality/no-fixed-test-wait.mjs',
  ]).trim()
}
const nativeVisibilityRuleFiles = new Map([
  ['tests/quality/no-hidden-native-ui.mjs', 'goonk/no-hidden-native-ui'],
  [
    'tests/quality/no-hidden-native-markup.mjs',
    'goonk/no-hidden-native-markup',
  ],
  [
    'tests/quality/no-hidden-native-template.mjs',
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
  const [status, file, ...additionalChanges] = git([
    'diff',
    ...(staged ? ['--cached'] : []),
    '--name-status',
    '--no-renames',
    '-z',
    base,
    '--',
    ...nativeVisibilityRuleFiles.keys(),
    'src',
    'web',
  ])
    .split('\0')
    .filter(Boolean)
  const rule = nativeVisibilityRuleFiles.get(file)
  return new Set(
    status === 'A' && rule && !additionalChanges.length ? [rule] : [],
  )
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
      if (line < hunk.currentEnd) return undefined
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
    return (
      firstLine === undefined ||
      lastLine === undefined ||
      !previousTimers.some(
        (prior) =>
          prior.line === firstLine &&
          prior.endLine === lastLine &&
          prior.column === message.column &&
          prior.endColumn === message.endColumn &&
          prior.endLine - prior.line === endLine - message.line,
      )
    )
  })
}
