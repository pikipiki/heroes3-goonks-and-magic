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
