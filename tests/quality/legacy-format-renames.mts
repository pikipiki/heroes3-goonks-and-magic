import { readFileSync } from 'node:fs'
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
const RECOGNIZED = RECORDS.parse(
  JSON.parse(
    readFileSync(
      new URL('./legacy-format-renames.json', import.meta.url),
      'utf8',
    ),
  ),
)

export function unformattedLegacyTest(
  file: string,
  current: string,
  base: string,
  comparison: readonly string[],
): string | undefined {
  const match = RECOGNIZED[file]
  if (!match || !CANDIDATE.test(file)) {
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
  const imports = new Map(Object.entries(match.imports))
  if (!sameErasedModule(source, current, imports)) {
    return undefined
  }

  return source
}
