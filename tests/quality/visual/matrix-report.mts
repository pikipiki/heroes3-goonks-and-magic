import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { compareStorybookPixels } from '../storybook-pixels.mts'
import { visualExitCode } from '../visual-changes.mts'
import { parseImageName } from './dependency-map.mjs'
import {
  classifyFailures,
  describeFailure,
  recheckCachedReference,
} from './stability.mts'

import { required } from '../../../src/browser/required-value.mts'
import type {
  MatrixComparisonOptions,
  ComparisonFolders,
} from './matrix-report.types.mts'
import type { Failure } from './stability.types.mts'
export type { MatrixComparisonOptions } from './matrix-report.types.mts'

async function checkCaptures(
  directory: string,
  images: readonly string[],
): Promise<void> {
  const actual = (await readdir(directory)).filter((file) =>
    file.endsWith('.png'),
  )
  const missing = images.filter((file) => !actual.includes(file))
  const unexpected = actual.filter((file) => !images.includes(file))
  if (missing.length || unexpected.length) {
    throw new Error(
      `Unexpected matrix screenshots in ${directory}: ${JSON.stringify({ missing, unexpected })}`,
    )
  }
}

async function compareScreens(
  expected: string,
  actual: string,
  output: string,
  images: readonly string[],
): Promise<Failure[]> {
  await Promise.all([
    checkCaptures(expected, images),
    checkCaptures(actual, images),
  ])
  const results = []
  for (const file of images) {
    const [reference, current] = await Promise.all([
      readFile(join(expected, file)),
      readFile(join(actual, file)),
    ])
    const { changedPixels, diff } = compareStorybookPixels(reference, current)
    if (changedPixels) await writeFile(join(output, file), PNG.sync.write(diff))

    results.push({ file, changedPixels })
  }

  return results
}

async function compareCaptures(
  file: string,
  directories: readonly [string, string],
): Promise<number> {
  const [first, second] = await Promise.all(
    directories.map((folder) => readFile(join(folder, file))),
  )

  return compareStorybookPixels(
    required(first, 'first capture'),
    required(second, 'second capture'),
  ).changedPixels
}

async function compareFreshReference(
  file: string,
  { freshReference, actual, differences }: ComparisonFolders,
): Promise<number> {
  const [reference, current] = await Promise.all(
    [freshReference, actual].map((folder) => readFile(join(folder, file))),
  )
  const { changedPixels, diff } = compareStorybookPixels(
    required(reference, 'reference capture'),
    required(current, 'current capture'),
  )
  const difference = join(differences, file)
  if (changedPixels) await writeFile(difference, PNG.sync.write(diff))
  else
    await rename(difference, join(freshReference, 'cached-difference-' + file))

  return changedPixels
}

export async function reportMatrixComparison({
  output,
  suite,
  images,
  recaptureCandidate,
  recaptureReference,
}: MatrixComparisonOptions): Promise<0 | 1> {
  const expected = join(output, 'expected')
  const actual = join(output, 'actual')
  const differences = join(output, 'differences')
  const repeat = join(output, 'repeat')
  await mkdir(differences)
  const results = await compareScreens(expected, actual, differences, images)
  const failures = results.filter(({ changedPixels }) => changedPixels > 0)
  const reportPath = join(output, 'comparison.json')
  await writeFile(
    reportPath,
    JSON.stringify({ results, failures }, null, 2) + '\n',
  )

  const screenOf: (file: string) => string = (file) =>
    required(parseImageName(file), 'screen name').screen

  const classified = await classifyFailures(failures, {
    screenOf,
    recapture: (screens) => recaptureCandidate(repeat, screens),
    compare: (file) => compareCaptures(file, [actual, repeat]),
  })
  const freshReference = join(output, 'fresh-reference')
  const rechecked = existsSync(join(expected, '.reused'))
    ? await recheckCachedReference(classified, {
        screenOf,
        recapture: (screens) => recaptureReference(freshReference, screens),
        compare: (file) =>
          compareFreshReference(file, { freshReference, actual, differences }),
      })
    : new Map<string, number>()

  const verifiedResults = results.map((result) =>
    rechecked.has(result.file)
      ? {
          ...result,
          cachedChangedPixels: result.changedPixels,
          changedPixels: rechecked.get(result.file),
        }
      : result,
  )
  const unresolved = classified
    .map((result) => ({
      ...result,
      changedPixels: rechecked.get(result.file) ?? result.changedPixels,
    }))
    .filter(({ changedPixels }) => changedPixels > 0)
  await writeFile(
    reportPath,
    JSON.stringify(
      { results: verifiedResults, failures: unresolved },
      null,
      2,
    ) + '\n',
  )
  console.log(
    `${results.length} screen comparisons, ${unresolved.length} differences.`,
  )
  for (const [file, changedPixels] of rechecked) {
    if (!changedPixels)
      console.log(`Matched a fresh capture of the deployed reference: ${file}`)
  }

  for (const failure of unresolved) console.error(describeFailure(failure))

  return visualExitCode(suite, unresolved.length)
}
