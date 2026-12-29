import { fileURLToPath } from 'node:url'
import { NATIVE_BRIDGE_OUTPUTS } from '../../scripts/build-native-bridges.mts'
import { TEMPORARY_STARTUP_OUTPUT } from '../../src/scripts/temporary-startup-catalogue.mts'
import { storedModule } from './browser-module-paths.mts'
import { browserSources } from './browser-modules.mjs'
import { reportCounts } from './browser-signals.mjs'
import { git } from './git-quality.mjs'

export const JAVASCRIPT_BASELINE =
  'tests/quality/handwritten-javascript-baseline.json'
const GENERATED_NATIVE_PROBE =
  'tests/fixtures/era-gameplay/henchmen-math/wasm-model.js'
const GENERATED_CATALOGS = [
  'generated/web/campaign-media-data.mjs',
  'generated/web/campaign-movie-data.mjs',
  'generated/web/creature-combat-profiles-data.mjs',
  'generated/web/goonk-hd-portraits-data.mjs',
  'generated/web/goonk-hero-portraits-data.mjs',
  'generated/web/spell-icons-data.mjs',
  TEMPORARY_STARTUP_OUTPUT,
  'generated/web/town/building-art.mjs',
]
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

function trackedFiles(): string[] {
  const listing = git(['ls-files', '-z']).split('\0')

  return listing.filter((file) => file !== '')
}

function generatedPaths(sources: readonly string[]): Set<string> {
  const destinations = sources.map((source) => storedModule(source, true))
  const generated = destinations.filter((file) => file.startsWith('generated/'))

  return new Set(generated)
}

function checkGeneratedFiles(
  files: readonly string[],
  sources: readonly string[],
): number {
  const generated = files.filter((file) => file.startsWith('generated/'))

  if (generated.length === 0) {
    return 0
  }

  const expected = generatedPaths(sources)
  const tracked = new Set(files)
  let violations = 0

  for (const file of generated) {
    if (!expected.has(file) && !GENERATED_CATALOGS.includes(file)) {
      console.error(`${file} has no browser TypeScript source.`)
      violations++
    }
  }

  const catalogs = GENERATED_CATALOGS.filter((file) => tracked.has(file))
  const required = [...expected].concat(catalogs)

  for (const file of required) {
    const served = file.replace(/^generated\//u, '')

    if (!tracked.has(file) || tracked.has(served)) {
      console.error(`Store the browser output only at ${file}.`)
      violations++
    }
  }

  return violations
}

function handwrittenJavascript(
  files: readonly string[],
  sources: readonly string[],
): string[] {
  const generatedWeb = files.some((file) => file.startsWith('generated/'))
  const emitted = new Set(
    sources.map((source) => storedModule(source, generatedWeb)),
  )

  for (const output of GENERATED_CATALOGS.concat(
    NATIVE_BRIDGE_OUTPUTS,
    GENERATED_NATIVE_PROBE,
  )) {
    emitted.add(output)
  }

  return files.filter((file) => JAVASCRIPT.test(file) && !emitted.has(file))
}

export function reportHandwrittenJavascript(
  options: readonly string[],
  base: string | undefined,
): number {
  const files = trackedFiles()
  const sources = browserSources(repositoryRoot)
  const layout = checkGeneratedFiles(files, sources)
  const status = reportCounts(
    {
      baseline: JAVASCRIPT_BASELINE,
      label: 'hand-written JavaScript files',
      current: countByFolder(handwrittenJavascript(files, sources)),
    },
    options,
    base,
  )

  return Math.max(status, Number(layout > 0))
}
