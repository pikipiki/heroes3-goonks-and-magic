import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { required } from '../../src/browser/required-value.mts'
import { expectedImages, isMatrixSuite } from './visual/matrix-plan.mjs'

import type {
  ComparisonFixture,
  QualificationCheckFixture,
  QualificationRunFixture,
} from './qualification-fixtures.types.mts'

export const repository = 'example/fixture'
export const reference = 'b'.repeat(40)
export const fingerprint = 'f'.repeat(64)

export function qualifiedParts(workflow: string): string[][] {
  const [, list] = required(
    /\n {8}parts:\n((?: {10}- .+\n)+)/.exec(workflow),
    'qualification parts',
  )

  return required(list, 'qualification parts list')
    .trim()
    .split('\n')
    .map((line) => line.trim().slice(2).split(' '))
}

export function partsWithSharedHostedArtifact(workflow: string): string[][] {
  const shared = ['online-login', 'online-notices']
  const listed = qualifiedParts(workflow).flat()
  const separate = listed.filter((part) => !shared.includes(part))
  const jobs = separate.map((part) => [part])

  jobs.push(shared)

  return jobs
}

export function comparisonRecords(
  jobs: readonly (readonly string[])[],
  sha: string,
  changes: Readonly<Record<string, object>> = {},
): ComparisonFixture[] {
  return jobs.flatMap((parts, job) =>
    parts.map((part) => {
      const [suite, shard] = part.split(':')
      if (suite === undefined) {
        throw new Error('Part has no suite')
      }

      const images = isMatrixSuite(suite) ? expectedImages(suite, shard) : []

      return {
        part,
        suite,
        images,
        captured: images,
        compared: true,
        passed: true,
        differences: 0,
        job,
        revision: sha,
        reference,
        declared: [],
        ...changes[suite],
      }
    }),
  )
}

export function checkRecords(
  names: string[],
  sha: string,
  engine: string[] = [],
): [
  QualificationCheckFixture,
  QualificationCheckFixture,
  QualificationCheckFixture,
  QualificationCheckFixture,
] {
  const common = { revision: sha, reference, declared: [], fingerprint }

  return [
    {
      ...common,
      name: 'packaged-0',
      temporaryBootDifferences: null,
      checks: names.slice(0, 5),
    },
    {
      ...common,
      name: 'packaged-1',
      temporaryBootDifferences: 0,
      checks: names.slice(5),
    },
    {
      ...common,
      name: 'journeys',
      fingerprint: '',
      temporaryBootDifferences: null,
      checks: ['journey-wog-setup'],
    },
    {
      ...common,
      name: 'engine-preparation-1',
      temporaryBootDifferences: null,
      checks: engine,
    },
  ]
}

export function qualificationRun(pin: {
  run: number
  sha: string
}): QualificationRunFixture {
  return {
    id: pin.run,
    head_sha: pin.sha,
    path: '.github/workflows/qualify-lot.yml',
    event: 'push',
    status: 'completed',
    conclusion: 'success',
    head_branch: 'qualify/lot',
    repository: { full_name: repository },
    head_repository: { full_name: repository },
  }
}

export const qualificationJobs = [
  { name: 'reconcile', conclusion: 'success' },
  { name: 'Every screen was compared once', conclusion: 'success' },
]

export const inherited = Object.fromEntries(
  Object.entries(process.env).filter(
    ([name]) => !/^(?:GITHUB|GOONK)_/u.test(name),
  ),
)

export const write = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}
