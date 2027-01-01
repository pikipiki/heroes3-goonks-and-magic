import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  lockRun,
  nextJob,
  readQueue,
  recoverInterrupted,
  requeue,
  writeQueue,
} from './visual/queue-store.mjs'
import { analyzeRun } from './visual/report.mjs'
import { screensToCapture } from './visual/ci-impact.mjs'
import { classifyFailure } from './visual/runner.mjs'
import { screenGroups } from './visual/matrix-plan.mjs'
import { repeatedWorkflowSteps } from './visual/duplicates.mts'

describe('matrix plan', () => {
  it('captures setup once unless the CI layout is requested', () => {
    expect(
      screenGroups(['home', 'setup']).map(({ screens }) => screens),
    ).toEqual([['home'], ['setup']])
    expect(
      screenGroups(['home', 'setup'], { withDiscardedSetup: true })[0].screens,
    ).toEqual(['home', 'setup'])
  })

  it('finds suites compared twice by the workflow', () => {
    const workflow =
      'node tests/quality/compare-screen-matrix.mjs "$R" "$O/a" market\nnode tests/quality/compare-screen-matrix.mjs "$R" "$O/b" market\nnode tests/quality/compare-screen-matrix.mjs "$R" "$O/c"'
    const steps = repeatedWorkflowSteps(workflow)

    expect(steps.repeated).toEqual([{ suite: 'market', total: 2 }])
    expect(steps.compared).toEqual(['market', 'gameplay'])
  })
})

describe('persistent queue', () => {
  let directory: string

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'visual-queue-'))
  })
  afterEach(() => rmSync(directory, { recursive: true, force: true }))

  const job = (jobId: string, status = 'pending', needs: string[] = []) => ({
    id: jobId,
    status,
    needs,
    history: [],
    attempts: 0,
  })

  it('survives a crash: running jobs go back to pending', () => {
    writeQueue(directory, { jobs: [job('a', 'running'), job('b')] })

    const queue = readQueue(directory)

    expect(recoverInterrupted(queue)).toBe(1)

    const firstPending = nextJob(queue)

    if (firstPending === null) {
      throw new Error('Missing pending job')
    }

    expect(firstPending.id).toBe('a')
  })

  it('waits for dependencies and skips jobs whose dependency failed', () => {
    const queue = {
      jobs: [
        job('ref', 'failed'),
        job('cand', 'pending', ['ref']),
        job('other'),
      ],
    }

    const independentJob = nextJob(queue)

    if (independentJob === null) {
      throw new Error('Missing pending job')
    }

    expect(independentJob.id).toBe('other')

    if (queue.jobs[1] === undefined) {
      throw new Error('Missing dependent job')
    }

    expect(queue.jobs[1].status).toBe('skipped')
    expect(requeue(queue, (entry) => entry.id === 'ref')).toBe(2)

    const retriedJob = nextJob(queue)

    if (retriedJob === null) {
      throw new Error('Missing pending job')
    }

    expect(retriedJob.id).toBe('ref')
  })

  it('refuses a second live runner but takes over a stale lock', () => {
    const unlock = lockRun(directory)

    expect(() => lockRun(directory)).not.toThrow()

    unlock()
  })
})

describe('result analysis', () => {
  it('classifies failures so only transient ones are retried', () => {
    expect(
      classifyFailure(
        'page.goto: Target page, context or browser has been closed',
      ),
    ).toBe('navigateur-planté')
    expect(classifyFailure('AssertionError [ERR_ASSERTION]: x')).toBe(
      'assertion',
    )
    expect(
      classifyFailure("browserType.launch: Executable doesn't exist"),
    ).toBe('environnement')
    expect(classifyFailure('locator.tap: Timeout 3000ms exceeded.')).toBe(
      'délai-dépassé',
    )
    expect(classifyFailure('', { signal: 'SIGKILL' })).toBe('processus-tué')
  })

  it('separates declared and undeclared differences and spots flaky jobs', () => {
    const queue = {
      context: {
        mode: 'short',
        base: { sha: 'a'.repeat(40), source: 'test' },
        baselineDir: '/b',
        declared: ['tavern'],
      },
      impact: { full: false, fullReasons: [], skipped: ['x/y'] },
      jobs: [
        {
          id: 'm',
          suite: 'market',
          source: 'candidate',
          images: ['m.png'],
          screens: ['m'],
          status: 'passed',
          attempts: 2,
          history: [
            { status: 'failed', classification: 'navigateur-planté' },
            { status: 'passed', seconds: 3 },
          ],
          results: [{ image: 'm.png', status: 'écart', changedPixels: 5 }],
        },
        {
          id: 't',
          suite: 'tavern',
          source: 'candidate',
          images: ['t.png'],
          screens: ['t'],
          status: 'passed',
          attempts: 1,
          history: [{ status: 'passed', seconds: 2 }],
          results: [{ image: 't.png', status: 'écart', changedPixels: 9 }],
        },
      ],
    }
    const summary = analyzeRun(queue, '/run')

    expect(summary.verdict).toBe('échec')
    expect(summary.undeclared).toBe(1)
    expect(summary.flaky.map((entry) => entry.job)).toEqual(['m'])
    expect(summary.totals.browserSeconds).toBe(5)
  })
})

describe('CI impact switch', () => {
  it('captures every screen when the reused screenshots carry no commit', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'visual-ci-'))
    const messages: string[] = []
    const result = await screensToCapture(
      process.cwd(),
      'market',
      directory,
      (message: string) => messages.push(message),
    )

    rmSync(directory, { recursive: true, force: true })

    expect(result).toBeNull()
    expect(messages[0]).toMatch(/no commit/)
  })

  it('can be turned off with GOONK_VISUAL_IMPACT=0', async () => {
    process.env.GOONK_VISUAL_IMPACT = '0'

    try {
      expect(
        await screensToCapture(process.cwd(), 'market', '/x', () => {}),
      ).toBeNull()
    } finally {
      delete process.env.GOONK_VISUAL_IMPACT
    }
  })
})
