import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { workflowJob } from './player-journeys-fixtures.mjs'
import { runRefusals } from './qualification/reuse-rules.mjs'
import storybook from './vitest.storybook.config.mts'

function read(file: string): string {
  return readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
}

const qualification = read('.github/workflows/qualify-lot.yml')

it('requires a green exact-revision preflight before running the qualification suites', () => {
  const preflight = workflowJob(qualification, 'preflight')
  const suites = workflowJob(qualification, 'suites')
  const short = read('.github/workflows/preflight-lot.yml')

  expect(preflight).toContain('head_sha="$GITHUB_SHA"')
  expect(preflight).toContain('status=success')
  expect(preflight).toContain('startswith("preflight/")')
  expect(suites).toContain('needs: preflight')
  expect(suites).toContain('bash tests/quality/qualification-suites.sh')
  expect(read('tests/quality/qualification-suites.sh')).toContain(
    'tests/quality run check:types\n',
  )
  expect(short).toContain('timeout-minutes: 7')
  expect(short).toContain('fail-fast: false')
  expect(short).toContain("branches: ['preflight/**', 'preflight-retry/**']")
})

it('runs all eight coverage parts and checks the declared gameplay and engine journeys', () => {
  const preflight = read('.github/workflows/preflight-lot.yml')
  const coverage = workflowJob(preflight, 'full-coverage')
  const runner = read('tests/quality/preflight-lot.sh')
  const plan = workflowJob(qualification, 'coverage-plan')
  const reconcile = workflowJob(qualification, 'reconcile')

  expect(coverage).toContain('uses: ./.github/workflows/qualify-lot.yml')
  expect(coverage).toContain('coverage_only: true')
  expect(workflowJob(qualification, 'coverage-plan')).toContain(
    'shards=[1,2,3,4,5,6,7,8]',
  )
  expect(plan).toContain('-f head_sha="$GITHUB_SHA"')
  expect(plan).toContain('candidate/measured-sha.txt')
  expect(reconcile).toContain('needs: [coverage-plan, measure-assembled]')
  expect(reconcile).toContain("needs.measure-assembled.result == 'success'")
  expect(workflowJob(qualification, 'measure')).toContain(
    "!cancelled() && needs.coverage-plan.result == 'success'",
  )
  expect(workflowJob(qualification, 'measure-assembled')).toContain(
    "needs.measure.result == 'success'",
  )
  expect(runner).toContain('gameplay|visual) run_visual')
  expect(runner).toContain('engine-journeys.sh --parts')
  expect(runner).toContain('export PACKAGED_CHECKS=')
})

it('shares the candidate engine archive and verifies it against the checked-out Git object', () => {
  const suites = workflowJob(qualification, 'suites')

  expect(suites).toContain('name: qualified-candidate-engine-archive')

  for (const jobName of ['browser-plan', 'packaged', 'engine', 'source127']) {
    const definition = workflowJob(qualification, jobName)

    expect(definition).toContain('name: qualified-candidate-engine-archive')
    expect(definition).toContain('goonk-candidate-engine-archive')
  }

  const staging = read('tests/quality/stage-package.sh')
  const compared = workflowJob(qualification, 'compared')

  expect(compared.match(/^ {12}scripts$/gmu)).toHaveLength(2)
  expect(staging).toContain('./scripts/engine-archive-path.mts')
  expect(staging).toContain('git rev-parse --verify "HEAD:$archive"')
  expect(staging).toContain('git hash-object "$temporary"')
  expect(staging).toContain('for attempt in 1 2')
  expect(staging).toContain('timeout 3m git cat-file blob')
})

it('reuses the two exact coverage measurements when every proof gate succeeded', () => {
  const repository = 'example/heroes'
  const proofPin = { run: 52159748847, sha: 'a'.repeat(40) }
  const owner = { full_name: repository }
  const qualificationRun = {
    id: proofPin.run,
    head_sha: proofPin.sha,
    head_branch: 'qualify/example',
    path: '.github/workflows/qualify-lot.yml',
    event: 'push',
    status: 'completed',
    conclusion: 'success',
    repository: owner,
    head_repository: owner,
  }
  const checks = [
    {
      name: 'Require successful preflight on this commit',
      conclusion: 'success',
    },
    { name: 'Select revisions for coverage', conclusion: 'success' },
    { name: 'reconcile', conclusion: 'success' },
    { name: 'Every screen was compared once', conclusion: 'success' },
  ]
  const skipped: [(typeof checks)[number], (typeof checks)[number]] = [
    { name: 'Assemble ${{ matrix.revision }} coverage', conclusion: 'skipped' },
    {
      name: 'Measure ${{ matrix.revision }} sources, shard ${{ matrix.shard }}',
      conclusion: 'skipped',
    },
  ]
  const facts = { run: qualificationRun, pin: proofPin, repository }

  expect(runRefusals({ ...facts, jobs: [...checks, ...skipped] })).toEqual([])
  expect(runRefusals({ ...facts, jobs: [...checks, skipped[0]] })).toHaveLength(
    1,
  )
  expect(
    runRefusals({ ...facts, jobs: [...checks, ...skipped, skipped[0]] }),
  ).toHaveLength(3)

  const missing = checks.filter(({ name }) => name !== 'reconcile')

  expect(
    runRefusals({ ...facts, jobs: [...missing, ...skipped] }),
  ).toHaveLength(2)
  expect(
    runRefusals({
      ...facts,
      jobs: [
        ...checks,
        ...skipped,
        { name: 'Play the real engine', conclusion: 'skipped' },
      ],
    }),
  ).toEqual(['Play the real engine: skipped'])
})

it('preloads MUI and React DOM before Storybook starts a browser', () => {
  const optimizedImports = storybook.optimizeDeps?.include

  expect(optimizedImports).toEqual(
    expect.arrayContaining([
      '@mui/material',
      '@mui/material/Button',
      '@mui/material/ButtonGroup',
      '@mui/material/Select',
      '@mui/material/utils',
      '@mui/x-charts/RadarChart',
      'react-dom',
    ]),
  )
})
