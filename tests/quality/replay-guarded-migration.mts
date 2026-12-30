import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'

import { z } from 'zod'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const VITEST = 'tests/quality/node_modules/vitest/vitest.mjs'
const CONFIG = 'tests/quality/vitest.config.mts'
const ACTIVE_TEST = /^tests\/quality\/[a-z\d_.-]+\.test\.mjs$/u
const OFFER = z.object({
  module: z.string(),
  input_path: z.string(),
  output_path: z.string(),
  source: z.string(),
})
const REVIEW = z.object({
  module: z.string(),
  syntax: z.string().optional(),
  diagnostics: z.array(z.string()),
  eslint: z.array(z.string()),
  source: z.string().optional(),
})
const RESULT = z.object({
  testResults: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      assertionResults: z.array(
        z.object({
          ancestorTitles: z.array(z.string()),
          title: z.string(),
          status: z.string(),
        }),
      ),
    }),
  ),
})
const ASSERTION = z.object({
  path: z.string(),
  name: z.string(),
  count: z.number().int().nonnegative(),
})

const ASSERTION_RESULT = z.tuple([z.string(), z.number().int().nonnegative()])

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function report(path: string): Map<string, string[]> {
  const { testResults } = RESULT.parse(readJson(path))
  const suites = testResults.filter(({ status }) => status === 'passed')
  const files = suites.map(({ name, assertionResults }) => {
    const outcomes = assertionResults.map(
      ({ status, ancestorTitles, title }) =>
        status + ' ' + [...ancestorTitles, title].join(' > '),
    )

    return [relative(process.cwd(), name), outcomes.sort()] satisfies [
      string,
      string[],
    ]
  })

  const unique = new Map(files)
  if (unique.size !== files.length) {
    throw new Error('Duplicate suites in the migration replay')
  }

  return unique
}

function counts(path: string): Map<string, string[]> {
  const files = new Map<string, string[]>()
  const trace = readFileSync(path, 'utf8').trimEnd()
  if (!trace) {
    return files
  }

  for (const line of trace.split('\n')) {
    const decoded: unknown = JSON.parse(line)
    const entry = ASSERTION.parse(decoded)
    const name = relative(process.cwd(), entry.path)
    const cases = files.get(name) ?? []
    cases.push(JSON.stringify([entry.name, entry.count]))
    files.set(name, cases)
  }

  for (const cases of files.values()) {
    cases.sort()
  }

  return files
}

function allAssertionsRecorded(
  outcomes: readonly string[],
  assertions: readonly string[] | undefined,
): boolean {
  if (!assertions || assertions.length !== outcomes.length) {
    return false
  }

  const recorded = assertions.map((entry) => {
    const decoded: unknown = JSON.parse(entry)
    const [name] = ASSERTION_RESULT.parse(decoded)

    return name
  })
  const passed = outcomes.map((entry) => entry.slice('passed '.length))

  passed.sort()
  recorded.sort()

  return equalNonempty(passed, recorded)
}

function equalNonempty(
  before: readonly string[] | undefined,
  after: readonly string[] | undefined,
): boolean {
  const haveResults = before !== undefined && before.length > 0

  return haveResults && JSON.stringify(before) === JSON.stringify(after)
}

function digest(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

function runVitest(targets: readonly string[], folder: string): void {
  const outcome = spawnSync(
    process.execPath,
    [
      VITEST,
      'run',
      '--config',
      CONFIG,
      '--reporter=json',
      '--outputFile=' + resolve(folder, 'replay.json'),
      ...targets,
    ],
    {
      env: {
        ...process.env,
        GOONK_MIGRATION_ASSERTIONS: resolve(folder, 'assertions-replay.ndjson'),
      },
      stdio: 'inherit',
    },
  )
  if (outcome.error || outcome.signal) {
    throw outcome.error ?? new Error(outcome.signal ?? 'Vitest interrupted')
  }
}

function verifiedCandidate(
  offer: z.infer<typeof OFFER>,
  checked: z.infer<typeof REVIEW> | undefined,
): string | undefined {
  const { input_path: original, output_path: target } = offer
  if (
    !ACTIVE_TEST.test(original) ||
    target !== original.replace(/\.mjs$/u, '.mts')
  ) {
    throw new Error('Unapproved replay path ' + target)
  }

  if (readFileSync(original, 'utf8') !== offer.source) {
    throw new Error('The original changed before replay: ' + original)
  }

  if (checked?.module !== offer.module) {
    throw new Error('The review does not match the offered module')
  }

  const compilationFailed = checked.syntax || checked.diagnostics.length
  if (compilationFailed || checked.eslint.length) {
    return undefined
  }

  const text = checked.source
  if (
    text === undefined ||
    guardedMigrationDifference(offer.source, text, target)
  ) {
    return undefined
  }

  return text
}

const [, , directory, baselineReport, baselineAssertions] = process.argv
const incompleteBaseline = !baselineReport || !baselineAssertions
if (!directory || incompleteBaseline) {
  throw new Error(
    'Usage: replay-guarded-migration.mts DIRECTORY ORIGINAL_REPORT ORIGINAL_ASSERTIONS',
  )
}

const expected = report(baselineReport)
const expectedCounts = counts(baselineAssertions)
const offers = z.array(OFFER).parse(readJson(resolve(directory, 'offres.json')))
const reviewed = z
  .array(REVIEW)
  .parse(readJson(resolve(directory, 'revue.json')))
if (offers.length !== reviewed.length) {
  throw new Error('The review is incomplete')
}

const temporary = new Map<
  string,
  { before: string; source: string; candidate: string }
>()
try {
  for (const [index, offer] of offers.entries()) {
    const candidate = verifiedCandidate(offer, reviewed[index])
    if (candidate === undefined) {
      continue
    }

    writeFileSync(offer.output_path, candidate, { flag: 'wx' })
    temporary.set(offer.output_path, {
      before: offer.source,
      source: offer.input_path,
      candidate,
    })
  }

  const accepted = []
  if (temporary.size > 0) {
    writeFileSync(resolve(directory, 'assertions-replay.ndjson'), '', {
      flag: 'wx',
    })
    runVitest([...temporary.keys()], directory)
    const actual = report(resolve(directory, 'replay.json'))
    const actualCounts = counts(resolve(directory, 'assertions-replay.ndjson'))
    for (const [target, { before, source, candidate }] of temporary) {
      const outcomes = expected.get(source)
      const passed =
        outcomes !== undefined &&
        outcomes.every((entry) => entry.startsWith('passed '))
      const sameTests = equalNonempty(outcomes, actual.get(target))
      const testsPreserved = passed && sameTests
      const originals = expectedCounts.get(source)
      const sameAssertions = equalNonempty(originals, actualCounts.get(target))
      const allCasesCounted =
        outcomes && allAssertionsRecorded(outcomes, originals)
      const assertionsPreserved = sameAssertions && allCasesCounted
      if (testsPreserved && assertionsPreserved) {
        accepted.push({
          source,
          target,
          candidate,
          diagnostics: [],
          proof: {
            originalSha256: digest(before),
            candidateSha256: digest(candidate),
            tests: outcomes.length,
            assertionTraceSha256: digest(JSON.stringify(originals)),
          },
        })
      }
    }
  }

  writeFileSync(
    resolve(directory, 'valides.ndjson'),
    accepted.map((line) => JSON.stringify(line) + '\n').join(''),
  )
  console.log(accepted.length + ' fichiers validés après rejeu')
} finally {
  for (const [target, { candidate }] of temporary) {
    if (readFileSync(target, 'utf8') === candidate) {
      unlinkSync(target)
    }
  }
}
