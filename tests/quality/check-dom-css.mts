import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { required } from '../../src/browser/required-value.mts'
import { additionalHiddenDeclarations } from './dom-visibility.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const initialReference = 'afb9ebd7158a73516e4f9555b1b73b53fa9bef45'
const requestedBase = process.env.QUALITY_BASE
const base =
  requestedBase && requestedBase !== '0'.repeat(40)
    ? requestedBase
    : initialReference
if (!/^[a-f0-9]{40}$/.test(base))
  throw new Error('QUALITY_BASE requires a full commit hash.')

const git = (argumentsList: readonly string[]): string =>
  execFileSync('git', argumentsList, { cwd: root, encoding: 'utf8' })
const categories = git([
  'diff',
  '--name-status',
  '--find-renames',
  '-z',
  base,
  '--',
  ':(glob)src/**/*.css',
  ':(glob)web/**/*.css',
]).split('\0')

for (let index = 0; index < categories.length - 1;) {
  const status = required(categories[index++], 'Git change status')
  const previousFile = required(categories[index++], 'Git change path')
  if (status === 'D') continue
  const filename = status.startsWith('R')
    ? required(categories[index++], 'Git rename destination')
    : previousFile
  const before = status === 'A' ? '' : git(['show', `${base}:${previousFile}`])
  const after = readFileSync(resolve(root, filename), 'utf8')
  for (const finding of additionalHiddenDeclarations(before, after, filename)) {
    process.stderr.write(
      `${filename}:${finding.line} ${finding.scope} adds ${finding.property}. Remove inactive UI at its source.\n`,
    )
    process.exitCode = 1
  }
}
