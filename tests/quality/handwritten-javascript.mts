import { fileURLToPath } from 'node:url'
import { servedModule } from './browser-module-paths.mjs'
import { browserSources } from './browser-modules.mjs'
import { reportCounts } from './browser-signals.mjs'
import { git } from './git-quality.mjs'

export const JAVASCRIPT_BASELINE =
  'tests/quality/handwritten-javascript-baseline.json'
const JAVASCRIPT = /\.[cm]?jsx?$/u
const FILE_NAME = /\/?[^/]+$/u
const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))

export function countByFolder(
  files: readonly string[],
): Record<string, number> {
  const counts = new Map<string, number>()

  for (const file of files) {
    const folder = file.replace(FILE_NAME, '') || '.'

    counts.set(folder, (counts.get(folder) ?? 0) + 1)
  }

  return Object.fromEntries(counts)
}

export function handwrittenJavascript(): string[] {
  const emitted = new Set(browserSources(repositoryRoot).map(servedModule))

  return git(['ls-files', '-z'])
    .split('\0')
    .filter((file) => JAVASCRIPT.test(file) && !emitted.has(file))
}

export function reportHandwrittenJavascript(
  options: readonly string[],
  base: string | undefined,
): number {
  return reportCounts(
    {
      baseline: JAVASCRIPT_BASELINE,
      label: 'hand-written JavaScript files',
      current: countByFolder(handwrittenJavascript()),
    },
    options,
    base,
  )
}
