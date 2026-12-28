import { check } from 'prettier'
import config from '../../prettier.config.mjs'
import { changedSources, git, lintable } from './git-quality.mjs'
import { verifiedLegacyRename } from './legacy-format-renames.mts'

function comparisonBase(args) {
  if (!args.length) return 'HEAD'
  const [flag, base] = args
  if (args.length !== 2 || flag !== '--base' || !/^[a-f0-9]{40}$/u.test(base)) {
    throw new Error('Usage: node check-format.mjs [--base <commit SHA>]')
  }
  return base === '0'.repeat(40) ? 'HEAD^' : base
}

const args = process.argv.slice(2)
const base = comparisonBase(args)
const staged = args.length === 0
const comparison = staged ? ['--cached'] : [base, 'HEAD']
const priorFiles = new Set(
  git(['ls-tree', '-r', '--name-only', '-z', base]).split('\0'),
)
const prefix = staged ? ':' : 'HEAD:'

for (const file of changedSources(comparison)) {
  if (!lintable.test(file) && !file.endsWith('.css')) continue
  const options = { ...config, filepath: file }
  const current = git(['show', prefix + file])
  if (await check(current, options)) continue
  if (
    priorFiles.has(file) &&
    !(await check(git(['show', `${base}:${file}`]), options))
  )
    continue
  const original = verifiedLegacyRename(file, base, comparison)
  if (original !== undefined) {
    const legacy = git(['show', `${base}:${original}`])
    if (!(await check(legacy, options))) continue
  }
  console.error(`Prettier: ${file}`)
  process.exitCode = 1
}

if (process.exitCode)
  console.error('Format the listed paths, then stage them again.')
