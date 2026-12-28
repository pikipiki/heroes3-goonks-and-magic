import { z } from 'zod'
import { sameErasedModule } from './check-erased-module.mts'
import { git } from './git-quality.mjs'

const RECORDS = z.record(
  z.string(),
  z.object({
    original: z.string(),
    imports: z.record(z.string(), z.string()),
  }),
)
const CANDIDATE = /^(?:tests|scripts|work\/browser-tests)\/.+\.mts$/u
const REGISTRY = 'tests/quality/legacy-format-renames.json'

export function verifiedLegacyRename(
  file: string,
  base: string,
  comparison: readonly string[],
): string | undefined {
  if (!CANDIDATE.test(file)) {
    return undefined
  }

  const revision = comparison.includes('--cached') ? ':' : 'HEAD:'
  const registry = RECORDS.parse(JSON.parse(git(['show', revision + REGISTRY])))
  const match = registry[file]
  if (!match) {
    return undefined
  }

  const original = file.replace(/\.mts$/u, '.mjs')
  if (match.original !== original) {
    return undefined
  }

  const changes = git([
    'diff',
    '--name-status',
    '-z',
    '--find-renames',
    ...comparison,
    '--',
    original,
    file,
  ])
  const [kind, before, after] = changes.split('\0')
  const validRename = kind?.startsWith('R') && before === original
  if (!validRename || after !== file) {
    return undefined
  }

  const source = git(['show', `${base}:${original}`])
  const current = git(['show', revision + file])
  const imports = new Map(Object.entries(match.imports))
  if (!sameErasedModule(source, current, imports)) {
    return undefined
  }

  return original
}
