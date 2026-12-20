import { join } from 'node:path'
import { expect, test } from 'vitest'
import { checkout, cli, fixture, put } from './wave3-fixture.mjs'

const target = 'tests/quality/visual-queue.mjs'
const source = join(checkout, target)
const queue = (stamp, jobs) =>
  JSON.stringify({
    version: 1,
    createdAt: stamp,
    context: {},
    jobs,
  })
const job = (jobId, status, attempts, history) => ({
  id: jobId,
  status,
  attempts,
  history,
  results: [],
})
function writeRuns(root) {
  put(
    root,
    'cache/runs/2024-01-01-alpha/queue.json',
    queue('2024-01-01T00:00:00Z', [
      job('alpha-failed', 'failed', 2, [
        { attempt: 1, status: 'failed' },
        { attempt: 2, status: 'failed' },
      ]),
      job('alpha-passed', 'passed', 1, [{ attempt: 1, status: 'passed' }]),
    ]),
  )
  put(
    root,
    'cache/runs/2024-02-01-beta/queue.json',
    queue('2024-02-01T00:00:00Z', [
      job('beta-failed', 'failed', 3, [{ attempt: 3, status: 'failed' }]),
      job('beta-queued', 'queued', 0, []),
    ]),
  )
}

test('show defaults to the latest run and failed jobs', () =>
  fixture((root) => {
    writeRuns(root)
    const result = cli(root, target, ['show'], source, source)
    expect(result.status, result.stderr + result.stdout).toBe(0)
    expect(result.stderr).toBe('')
    expect(result.stdout).toContain('beta-failed')
    expect(result.stdout).not.toContain('alpha-failed')
    expect(result.stdout).not.toContain('beta-queued')
  }))

test('show filters failed jobs by substring and selects explicit runs', () =>
  fixture((root) => {
    writeRuns(root)
    const byName = cli(
      root,
      target,
      ['show', '--run', '2024-01-01-alpha', 'alpha'],
      source,
      source,
    )
    expect(byName.status, byName.stderr + byName.stdout).toBe(0)
    expect(byName.stdout).toContain('alpha-failed')
    expect(byName.stdout).toContain('alpha-passed')

    const runDir = join(root, 'cache/runs/2024-01-01-alpha')
    const byDir = cli(
      root,
      target,
      ['show', '--run', runDir, 'alpha'],
      source,
      source,
    )
    expect(byDir.status, byDir.stderr + byDir.stdout).toBe(0)
    expect(byDir.stdout).toContain('alpha-failed')

    const missing = cli(
      root,
      target,
      ['show', '--run', '2024-01-01-alpha', 'zeta-nothing'],
      source,
      source,
    )
    expect(missing.status, missing.stderr + missing.stdout).toBe(0)
    expect(missing.stdout).toContain('Aucun job correspondant.')
  }))
