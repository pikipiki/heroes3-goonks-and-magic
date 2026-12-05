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
export const nativeVisibilityRule = 'goonk/no-hidden-native-ui'

export function git(args) {
  return execFileSync('git', args, {
    cwd: repository,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
}

export function canSeedNativeVisibility(base, staged = false) {
  const rule = 'tests/quality/no-hidden-native-ui.mjs'
  const diff = git([
    'diff',
    ...(staged ? ['--cached'] : []),
    '--name-status',
    '--no-renames',
    '-z',
    base,
    '--',
    rule,
    'src',
    'web',
  ])
  return diff === `A\0${rule}\0`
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
