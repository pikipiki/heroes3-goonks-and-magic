import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { workflowJob } from './player-journeys-fixtures.mjs'

const QUALIFICATION = readFileSync(
  new URL('../../.github/workflows/qualify-lot.yml', import.meta.url),
  'utf8',
)

it('uses browser evidence only after binding a successful donor to the exact package', () => {
  const plan = workflowJob(QUALIFICATION, 'browser-plan')
  const compared = workflowJob(QUALIFICATION, 'compared')

  expect(plan.indexOf('actions/setup-node@')).toBeLessThan(
    plan.indexOf('Authenticate unchanged browser inputs'),
  )
  expect(plan).toContain('assert.equal(run.run_attempt, 1)')
  expect(plan).toContain('runRefusals({run,')
  expect(plan).toContain(
    'GOONK_TEST_ORIGIN=http://127.0.0.1:8767 bash tests/quality/stage-package.sh',
  )
  expect(plan).not.toContain('GOONK_TEST_ORIGIN:')
  expect(plan).toContain('sha256sum --check')
  expect(plan).toContain('stage-package.sh')
  expect(plan).toContain('packaged-fingerprint.txt')
  expect(plan).toContain('public-fingerprint.txt')
  expect(plan).toContain('pnpm run verify:web')
  expect(plan).toContain("'--no-renames'")
  expect(plan).toContain('.total_commits')
  expect(compared).toContain('name: identical-browser-inputs')
  expect(compared).toContain('name: browser-inputs')
  expect(compared).toContain('Every screen was compared once')
  expect(plan).toContain('test -s "$fingerprint"')

  for (const jobName of [
    'packages',
    'compare',
    'packaged',
    'engine',
    'hosted-server',
    'hosted-engine',
    'journeys',
    'source127',
  ]) {
    const definition = workflowJob(QUALIFICATION, jobName)

    expect(definition).toContain("needs.browser-plan.outputs.reuse != 'true'")
  }
})
