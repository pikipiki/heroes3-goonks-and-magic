import { comparisonGaps } from '../visual/matrix-plan.mjs'

const qualificationPath = '.github/workflows/qualify-lot.yml'
const publicationPath = '.github/workflows/pages.yml'
const evidenceStep =
  '      - name: Gate Pages on the authenticated full coverage report\n'
const documentation =
  /^(?:MIGRATION_TYPESCRIPT\.md|docs\/typescript-migration\/lots\/[\w.-]+)$/u
const comparisonJob = 'Every screen was compared once'
const repeatedCoverageJobs = new Set([
  'Assemble ${{ matrix.revision }} coverage',
  'Measure ${{ matrix.revision }} sources, shard ${{ matrix.shard }}',
])
const coverageGateJobs = [
  'Require successful preflight on this commit',
  'Select revisions for coverage',
  'reconcile',
]
const browserDriverPath =
  /^(?:\.github\/|work\/browser-tests\/|tests\/fixtures\/|tests\/quality\/(?![^/]+\.test\.(?:mjs|mts)$))/u
const browserContractTests = new Set([
  'tests/era-rogue-ambush-native.test.mjs',
  'tests/era-rogue-ambush-native.test.mts',
])
const outsideDriverScript =
  /^(?:scripts|src\/scripts|tools)\/.+\.(?:[cm]?[jt]sx?|sh|py)$/u
const browserConfiguration =
  /(?:^|\/)(?:\.storybook\/|pnpm-lock\.yaml$|\.npmrc$)|\.stories\.[cm]?[jt]sx?$/u

export function browserDriverRefusals(paths, referencesDriver) {
  return paths.flatMap((path) => {
    const changesDriver =
      browserContractTests.has(path) ||
      browserDriverPath.test(path) ||
      browserConfiguration.test(path)
    const changesDependency =
      outsideDriverScript.test(path) && referencesDriver(path)
    if (changesDriver || changesDependency)
      return [`${path} changed a browser qualification input`]

    return []
  })
}

const sameMembers = (left, right) =>
  JSON.stringify([...new Set(left)].sort()) ===
  JSON.stringify([...new Set(right)].sort())

export function readEvidencePin(workflow) {
  const run = /^ +COVERAGE_EVIDENCE_RUN: '(\d+)'$/mu.exec(workflow)?.[1]
  const sha = /^ +COVERAGE_EVIDENCE_SHA: ([\da-f]{40})$/mu.exec(workflow)?.[1]
  if (!run || !sha) throw new Error('pages.yml names no qualification run')
  return { run: Number(run), sha }
}

export function withoutEvidencePins(workflow) {
  const [before, step, ...others] = workflow.split(evidenceStep)
  if (step === undefined || others.length)
    throw new Error('pages.yml has no single coverage evidence step')
  const end = step.indexOf('\n      - ')
  const pinned = step
    .slice(0, end)
    .replace(/\b[\da-f]{64}\b/gu, 'digest')
    .replace(/\b[\da-f]{40}\b/gu, 'revision')
    .replace(/\b\d{8,}\b/gu, 'number')
    .replace(/coveredModules\.length,\d+/u, 'coveredModules.length')
  return before + evidenceStep + pinned + step.slice(end)
}

export function changeRefusals(paths, workflows) {
  return paths.flatMap((path) => {
    if (documentation.test(path)) return []
    if (
      path === publicationPath &&
      withoutEvidencePins(workflows.qualified) ===
        withoutEvidencePins(workflows.published)
    )
      return []
    return [`${path} changed since the qualification`]
  })
}

export function runRefusals({ run, jobs, pin, repository }) {
  const expected = {
    id: pin.run,
    head_sha: pin.sha,
    path: qualificationPath,
    event: 'push',
    status: 'completed',
    conclusion: 'success',
  }
  const refusals = Object.entries(expected)
    .filter(([field, value]) => run[field] !== value)
    .map(([field]) => `unexpected ${field} of the qualification: ${run[field]}`)
  if (!run.head_branch?.startsWith('qualify/'))
    refusals.push(`unexpected branch ${run.head_branch}`)
  for (const owner of [run.repository, run.head_repository])
    if (owner?.full_name !== repository)
      refusals.push(`unexpected repository ${owner?.full_name}`)
  const repeatedCoverage = jobs.filter(
    ({ name, conclusion }) =>
      repeatedCoverageJobs.has(name) && conclusion === 'skipped',
  )
  const repeatedNames = repeatedCoverage.map(({ name }) => name)
  const expectedSkips =
    repeatedCoverage.length === repeatedCoverageJobs.size &&
    sameMembers(repeatedNames, repeatedCoverageJobs)
  const provenCoverage = coverageGateJobs.every((name) =>
    jobs.some((job) => job.name === name && job.conclusion === 'success'),
  )
  for (const { name, conclusion } of jobs) {
    const alreadyMeasured =
      expectedSkips &&
      provenCoverage &&
      conclusion === 'skipped' &&
      repeatedCoverageJobs.has(name)
    if (conclusion !== 'success' && !alreadyMeasured) {
      refusals.push(`${name}: ${conclusion}`)
    }
  }
  if (!jobs.some(({ name }) => name === comparisonJob))
    refusals.push(`${comparisonJob}: missing`)
  return refusals
}

export function findArtifact(artifacts, name, pin) {
  const found = artifacts
    .filter((artifact) => artifact.name === name)
    .sort((first, second) => (first.created_at < second.created_at ? 1 : -1))
  const attempts = new Set(found.map((artifact) => artifact.created_at))
  if (!found.length || attempts.size !== found.length)
    throw new Error(`${found.length} artifacts are named ${name}`)
  const [{ id: number, expired, digest, workflow_run: origin }] = found
  if (expired) throw new Error(`${name} has expired`)
  if (origin?.id !== pin.run || origin.head_sha !== pin.sha)
    throw new Error(`${name} comes from another run`)
  if (!/^sha256:[\da-f]{64}$/u.test(digest ?? ''))
    throw new Error(`${name} has no digest`)
  return { id: number, digest: digest.slice('sha256:'.length) }
}

function contextRefusals(record, { sha, reference, declared }) {
  const label = record.part ?? record.name
  const refusals = []
  if (record.revision !== sha) refusals.push(`${label}: another revision`)
  if (!reference || record.reference !== reference)
    refusals.push(`${label}: another visual reference`)
  if (!sameMembers(record.declared, declared))
    refusals.push(`${label}: other declared visual changes`)
  return refusals
}

export function comparisonRefusals(records, context) {
  const refusals = records.flatMap((record) => [
    ...contextRefusals(record, context),
    ...(record.passed ? [] : [`${record.part}: failed`]),
  ])
  for (const [problem, screens] of Object.entries(comparisonGaps(records)))
    if (screens.length) refusals.push(`${screens.length} screens ${problem}`)
  return refusals
}

export function suiteRefusals(suite, records, declared) {
  const parts = records.filter((record) => record.suite === suite)
  if (!parts.length) return [`${suite}: not compared`]
  if (!parts.every(({ compared }) => compared === true))
    return [`${suite}: no comparison with the reference`]
  if (!parts.every(({ differences }) => Number.isInteger(differences)))
    return [`${suite}: unknown number of differences`]
  const changed = parts.some(({ differences }) => differences > 0)
  if (changed === declared.includes(suite)) return []
  return [
    changed
      ? `${suite}: changed without a declaration`
      : `${suite}: declared without a change`,
  ]
}

export function journeyRefusals(journey, checks, { sha }) {
  const passed = checks.some(
    (record) => record.revision === sha && record.checks.includes(journey),
  )
  return passed ? [] : [`${journey}: not qualified`]
}

export function engineRefusals(checks, expected, { sha }) {
  const records = checks.filter(({ name }) => name.startsWith('engine-'))
  const refusals = records
    .filter(({ revision }) => revision !== sha)
    .map(({ name }) => `${name}: another revision`)
  const passed = records.flatMap((record) => record.checks)
  if (passed.length !== expected.length || !sameMembers(passed, expected))
    refusals.push('engine journeys: other checks were qualified')
  const [fingerprint, ...others] = new Set(
    records.map((record) => record.fingerprint),
  )
  if (others.length || !/^[\da-f]{64}$/u.test(fingerprint))
    refusals.push('engine journeys: no single fingerprint')
  return refusals
}

export function packagedRefusals(checks, expected, context) {
  const records = checks.filter(({ name }) => name.startsWith('packaged-'))
  const refusals = records.flatMap((record) => contextRefusals(record, context))
  const passed = records.flatMap((record) => record.checks)
  if (passed.length !== expected.length || !sameMembers(passed, expected))
    refusals.push('packaged game: other checks were qualified')
  const fingerprints = new Set(records.map(({ fingerprint }) => fingerprint))
  if (
    fingerprints.size !== 1 ||
    !/^[\da-f]{64}$/u.test([...fingerprints].join())
  )
    refusals.push('packaged game: no single fingerprint')
  const boots = records
    .map(({ temporaryBootDifferences: count }) => count)
    .filter((count) => count !== null)
  if (boots.length !== 1 || !Number.isInteger(boots[0]))
    return [...refusals, 'temporary-boot: not compared']
  if (boots[0] > 0 !== context.declared.includes('temporary-boot'))
    refusals.push('temporary-boot: changes and declaration differ')
  return refusals
}
