import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  checkRecords,
  comparisonRecords,
  fingerprint,
  qualificationJobs,
  qualificationRun,
  qualifiedParts,
  reference,
  repository,
} from './qualification-fixtures.mts'
import {
  changeRefusals,
  comparisonRefusals,
  engineRefusals,
  findArtifact,
  journeyRefusals,
  packagedRefusals,
  readEvidencePin,
  runRefusals,
  suiteRefusals,
  withoutEvidencePins,
} from './qualification/reuse-rules.mjs'

import { required } from '../../src/browser/required-value.mts'
import type {
  QualificationArtifact,
  EngineCheck,
  PackageCheck,
  EvidenceContext,
} from './qualification/reuse-rules.mjs'

const read = (name: string) =>
  readFileSync(
    new URL(`../../.github/workflows/${name}.yml`, import.meta.url),
    'utf8',
  )

const pages = read('pages')
const pin = { run: 51264131410, sha: 'a'.repeat(40) }
const context: EvidenceContext = { sha: pin.sha, reference, declared: [] }
const parts = qualifiedParts(read('qualify-lot'))
const names = Array.from({ length: 9 }, (entry, index) => `check ${index}`)

it('reads the qualification named by the publication', () => {
  const { run, sha } = readEvidencePin(pages)

  expect(run).toBeGreaterThan(0)
  expect(sha).toMatch(/^[\da-f]{40}$/u)
  expect(() => readEvidencePin('jobs: {}')).toThrow('names no qualification')
  expect(() =>
    readEvidencePin(pages.replace(/COVERAGE_EVIDENCE_SHA: \w+/u, '')),
  ).toThrow('names no qualification')
})

it('accepts new evidence numbers in pages.yml and nothing else', () => {
  const { run, sha } = readEvidencePin(pages)
  const published = pages
    .replaceAll(String(run), '61264131410')
    .replaceAll(sha, 'c'.repeat(40))
    .replace(/zip is [\da-f]{64}/u, `zip is ${'d'.repeat(64)}`)
    .replace(/coveredModules\.length,\d+/u, 'coveredModules.length,999')
  const workflows = { qualified: pages, published }
  const path = '.github/workflows/pages.yml'

  expect(published).not.toBe(pages)
  expect(changeRefusals([path], workflows)).toEqual([])

  for (const altered of [
    published.replace('set -euo pipefail', 'set -uo pipefail'),
    published.replace('fail-fast: false', 'fail-fast: true'),
    published.replace('sha256sum --check', 'sha256sum --check || true'),
    published.replace(/actions\/checkout@\w+/u, 'actions/checkout@main'),
  ])
    expect(
      changeRefusals([path], { qualified: pages, published: altered }),
    ).toEqual([`${path} changed since the qualification`])

  expect(() => withoutEvidencePins('jobs: {}')).toThrow('no single coverage')
  expect(() => withoutEvidencePins(pages + pages)).toThrow('no single coverage')
})

it('accepts lot documentation and refuses every other changed file', () => {
  const accepted = [
    'MIGRATION_TYPESCRIPT.md',
    'docs/typescript-migration/lots/G4-example.md',
  ]
  const refused = [
    'web/mobile.mjs',
    'src/ui/theme.mjs',
    'pnpm-lock.yaml',
    'tests/quality/visual-changes.mjs',
    'work/browser-tests/menu-launch-e2e.mjs',
    'docs/typescript-migration/g2-proofs.json',
    '.github/workflows/qualify-lot.yml',
  ]

  expect(changeRefusals([...accepted, ...refused], {})).toEqual(
    refused.map((path) => `${path} changed since the qualification`),
  )
})

it('accepts only a successful qualification of the same revision and repository', () => {
  const run = qualificationRun(pin)
  const facts = { run, jobs: qualificationJobs, pin, repository }

  expect(runRefusals(facts)).toEqual([])

  for (const change of [
    { id: 1 },
    { head_sha: 'c'.repeat(40) },
    { conclusion: 'failure' },
    { status: 'in_progress' },
    { event: 'pull_request' },
    { path: '.github/workflows/other.yml' },
    { head_branch: 'main' },
    { head_branch: undefined },
    { repository: { full_name: 'example/fork' } },
    { head_repository: null },
  ])
    expect(runRefusals({ ...facts, run: { ...run, ...change } })).toHaveLength(
      1,
    )

  expect(
    runRefusals({
      ...facts,
      jobs: [...qualificationJobs, { name: 'other', conclusion: 'skipped' }],
    }),
  ).toEqual(['other: skipped'])
  expect(runRefusals({ ...facts, jobs: [] })).toEqual([
    'Every screen was compared once: missing',
  ])
})

it('finds one authenticated artifact of the qualification', () => {
  const artifact = {
    id: 7,
    name: 'qualified-results',
    expired: false,
    digest: `sha256:${fingerprint}`,
    workflow_run: { id: pin.run, head_sha: pin.sha },
  }

  const find = (...artifacts: QualificationArtifact[]) =>
    findArtifact(artifacts, 'qualified-results', pin)

  expect(find(artifact)).toEqual({ id: 7, digest: fingerprint })
  expect(() => find()).toThrow('0 artifacts')
  expect(() => find(artifact, artifact)).toThrow('2 artifacts')

  const attempt = (number: number, hour: number) => ({
    ...artifact,
    id: number,
    created_at: `2026-12-23T${hour}:00:00Z`,
  })

  const [failed, rerun] = [attempt(8, 14), attempt(9, 15)]

  expect(find(failed, rerun).id).toBe(9)
  expect(find(rerun, failed).id).toBe(9)
  expect(() => find(rerun, attempt(10, 15))).toThrow('2 artifacts')
  expect(() => find(failed, { ...rerun, expired: true })).toThrow('has expired')
  expect(() => find({ ...artifact, expired: true })).toThrow('has expired')

  for (const origin of [
    undefined,
    { id: 1, head_sha: pin.sha },
    { id: pin.run, head_sha: 'c'.repeat(40) },
  ])
    expect(() => find({ ...artifact, workflow_run: origin })).toThrow(
      'another run',
    )

  for (const digest of [undefined, 'sha256:12'])
    expect(() => find({ ...artifact, digest })).toThrow('no digest')
})

it('accepts complete comparisons made against the same reference', () => {
  const records = comparisonRecords(parts, pin.sha)

  expect(comparisonRefusals(records, context)).toEqual([])

  if (records[0] === undefined) {
    throw new Error('Missing comparison record')
  }

  const refusals = (change: object, wanted = context) =>
    comparisonRefusals(
      [
        { ...required(records[0], 'comparison record'), ...change },
        ...records.slice(1),
      ],
      {
        ...wanted,
      },
    )

  expect(refusals({ revision: 'c'.repeat(40) })).toEqual([
    `${records[0].part}: another revision`,
  ])
  expect(refusals({ reference: 'c'.repeat(40) })).toEqual([
    `${records[0].part}: another visual reference`,
  ])
  expect(refusals({ declared: ['market'] })).toEqual([
    `${records[0].part}: other declared visual changes`,
  ])
  expect(refusals({ passed: false })).toEqual([`${records[0].part}: failed`])
  expect(refusals({}, { ...context, reference: '' })).toHaveLength(
    records.length,
  )
  expect(comparisonRefusals(records.slice(1), context)).toEqual([
    `${records[0].images.length} screens missing`,
  ])
})

it('requires the declared suites to be exactly the changed ones', () => {
  const records = comparisonRecords(parts, pin.sha, {
    market: { differences: 3 },
    tavern: { compared: false },
    campaigns: { differences: undefined },
  })

  expect(suiteRefusals('market', records, ['market'])).toEqual([])
  expect(suiteRefusals('henchman', records, ['market'])).toEqual([])
  expect(suiteRefusals('market', records, [])).toEqual([
    'market: changed without a declaration',
  ])
  expect(suiteRefusals('henchman', records, ['henchman'])).toEqual([
    'henchman: declared without a change',
  ])
  expect(suiteRefusals('tavern', records, ['tavern'])).toEqual([
    'tavern: no comparison with the reference',
  ])
  expect(suiteRefusals('campaigns', records, [])).toEqual([
    'campaigns: unknown number of differences',
  ])
  expect(suiteRefusals('army-quotes', records, [])).toEqual([
    'army-quotes: not compared',
  ])
})

it('accepts a journey only when it passed on the qualified revision', () => {
  const checks = checkRecords(names, pin.sha)

  expect(journeyRefusals('journey-wog-setup', checks, context)).toEqual([])
  expect(journeyRefusals('journey-map-rail', checks, context)).toHaveLength(1)
  expect(
    journeyRefusals('journey-wog-setup', checks, { sha: 'c'.repeat(40) }),
  ).toHaveLength(1)
})

it('accepts the real engine journeys only with every check on one package', () => {
  const [record] = checkRecords([], pin.sha, names).slice(-1)

  if (record === undefined) {
    throw new Error('Missing engine check')
  }

  const halves = [names.slice(0, 4), names.slice(4)].map((checks, index) => ({
    ...record,
    name: `engine-part-${index}`,
    checks,
  }))
  const [first, second] = halves

  if (first === undefined || second === undefined) {
    throw new Error('Missing engine half')
  }

  const refusals = (records: EngineCheck[]) =>
    engineRefusals(records, names, context)

  const packaged = { ...record, name: 'packaged-0', checks: ['other'] }

  expect(refusals([...halves, packaged])).toEqual([])
  expect(refusals([first])).toEqual([
    'engine journeys: other checks were qualified',
  ])
  expect(refusals([first, { ...second, revision: 'other' }])).toEqual([
    'engine-part-1: another revision',
  ])

  for (const other of ['e'.repeat(64), ''])
    expect(refusals([first, { ...second, fingerprint: other }])).toEqual([
      'engine journeys: no single fingerprint',
    ])

  expect(refusals([])).toEqual([
    'engine journeys: other checks were qualified',
    'engine journeys: no single fingerprint',
  ])
})

it('accepts the packaged game only with every check on one package', () => {
  const [first, second, journeys] = checkRecords(names, pin.sha)

  const refusals = (records: PackageCheck[], wanted = context) =>
    packagedRefusals(records, names, wanted)

  expect(refusals([first, second, journeys])).toEqual([])
  expect(refusals([first, { ...second, reference: 'other' }])).toEqual([
    'packaged-1: another visual reference',
  ])
  expect(refusals([first, { ...second, checks: names.slice(6) }])).toEqual([
    'packaged game: other checks were qualified',
  ])
  expect(
    refusals([first, { ...second, checks: [...names.slice(6), 'other'] }]),
  ).toEqual(['packaged game: other checks were qualified'])

  for (const other of ['e'.repeat(64), ''])
    expect(refusals([first, { ...second, fingerprint: other }])).toEqual([
      'packaged game: no single fingerprint',
    ])

  expect(
    refusals([
      { ...first, fingerprint: '' },
      { ...second, fingerprint: '' },
    ]),
  ).toEqual(['packaged game: no single fingerprint'])

  const changed = { ...second, temporaryBootDifferences: 2 }

  expect(refusals([first, changed])).toEqual([
    'temporary-boot: changes and declaration differ',
  ])

  const declared = ['temporary-boot']

  expect(
    refusals(
      [
        { ...first, declared },
        { ...changed, declared },
      ],
      { ...context, declared },
    ),
  ).toEqual([])

  for (const count of [null, 'many'])
    expect(
      refusals([first, { ...second, temporaryBootDifferences: count }]),
    ).toEqual(['temporary-boot: not compared'])
})
