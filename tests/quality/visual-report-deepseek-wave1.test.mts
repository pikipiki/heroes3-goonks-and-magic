import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { analyzeRun } from './visual/report.mts'

import type { VisualJob, VisualQueue } from './visual/report.mts'

function job(overrides: Partial<VisualJob>): VisualJob {
  return {
    id: 'job-1',
    suite: 'login',
    source: 'candidate',
    engine: 'chromium',
    language: 'fr',
    width: 1280,
    screens: ['home'],
    status: 'passed',
    attempts: 1,
    images: ['home.png'],
    results: [],
    history: [{ status: 'passed', seconds: 2 }],
    ...overrides,
  }
}

function makeQueue(
  jobs: VisualJob[],
  extra: {
    context?: Partial<VisualQueue['context']>
    impact?: Partial<VisualQueue['impact']>
  } = {},
): VisualQueue {
  return {
    context: {
      mode: 'full',
      base: { sha: 'abcdef0123456789', source: 'main' },
      baselineDir: '/baselines',
      declared: [],
      ...extra.context,
    },
    impact: { skipped: [], full: false, fullReasons: [], ...extra.impact },
    jobs,
  }
}

function tempRun(): string {
  return mkdtempSync(join(tmpdir(), 'visual-report-'))
}

it('collects differences, unreferenced images and counts totals', () => {
  const runDir = tempRun()

  try {
    const queue = makeQueue(
      [
        job({
          id: 'j1',
          results: [
            { status: 'écart', image: 'home.png', changedPixels: 120 },
            { status: 'identique', image: 'other.png' },
          ],
        }),
        job({
          id: 'j2',
          suite: 'checkout',
          results: [
            { status: 'écart', image: 'cart.png', changedPixels: 40 },
            { status: 'sans-référence', image: 'new.png' },
          ],
          history: [{ status: 'passed', seconds: 3 }],
        }),
      ],
      { context: { declared: ['checkout'] } },
    )

    const summary = analyzeRun(queue, runDir)

    expect(summary.totals).toMatchObject({
      jobs: 2,
      passed: 2,
      failed: 0,
      images: 2,
      skippedScreens: 0,
      browserSeconds: 5,
    })
    expect(summary.differences.map((difference) => difference.image)).toEqual([
      'home.png',
      'cart.png',
    ])

    if (summary.differences[0] === undefined) {
      throw new Error('Missing home difference')
    }

    if (summary.differences[1] === undefined) {
      throw new Error('Missing cart difference')
    }

    expect(summary.differences[0].changedPixels).toBe(120)
    expect(summary.differences[0].expected).toBe('/baselines/login/home.png')
    expect(summary.differences[0].diff).toBe(
      join(runDir, 'differences', 'login', 'home.png'),
    )
    expect(summary.differences[1].declared).toBe(true)
    expect(summary.differences[0].declared).toBe(false)
    expect(summary.unreferenced).toEqual([
      { suite: 'checkout', image: 'new.png' },
    ])
    expect(summary.undeclared).toBe(1)
    expect(summary.verdict).toBe('échec')
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('reports failed, pending and running jobs and marks run incomplete', () => {
  const runDir = tempRun()

  try {
    mkdirSync(join(runDir, 'logs'), { recursive: true })
    writeFileSync(
      join(runDir, 'logs', 'j-fail.log'),
      'noise\nAssertionError: expected true\nmore noise\n',
    )

    const queue = makeQueue([
      job({
        id: 'j-fail',
        status: 'failed',
        attempts: 2,
        results: [{ status: 'sans-référence', image: 'x.png' }],
        history: [
          { status: 'failed', classification: 'timeout', seconds: 1 },
          { status: 'passed', seconds: 1 },
          { status: 'failed', classification: 'assertion' },
        ],
      }),
      job({ id: 'j-pending', status: 'pending', history: [] }),
      job({ id: 'j-running', status: 'running', history: [] }),
    ])

    const summary = analyzeRun(queue, runDir)

    expect(summary.verdict).toBe('incomplet')
    expect(summary.totals.failed).toBe(1)
    expect(summary.totals.pending).toBe(2)
    expect(summary.totals.skipped).toBe(0)
    expect(summary.failures).toHaveLength(1)

    const failure = summary.failures[0]

    if (failure === undefined) {
      throw new Error('Missing failed capture')
    }

    expect(failure.job).toBe('j-fail')
    expect(failure.classification).toBe('assertion')
    expect(failure.attempts).toBe(2)
    expect(failure.error).toContain('AssertionError')
    expect(failure.log).toBe(join(runDir, 'logs', 'j-fail.log'))
    expect(failure.retry).toContain('--suite login')
    expect(failure.retry).toContain('--screen home')
    expect(failure.retry).toContain('--engine chromium')
    expect(failure.retry).toContain('--lang fr')
    expect(failure.retry).toContain('--width 1280')
    expect(summary.unreferenced).toEqual([{ suite: 'login', image: 'x.png' }])
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('classifies flaky jobs that passed after a failure', () => {
  const runDir = tempRun()

  try {
    const queue = makeQueue([
      job({
        status: 'passed',
        history: [
          { status: 'failed', classification: 'timeout', seconds: 1 },
          { status: 'passed', seconds: 2 },
          { status: 'failed', classification: 'closed' },
        ],
      }),
    ])

    const summary = analyzeRun(queue, runDir)

    expect(summary.flaky).toEqual([
      { job: 'job-1', classifications: ['timeout', 'closed'] },
    ])
    expect(summary.verdict).toBe('réussi')
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('fails gracefully with no jobs and empty context', () => {
  const runDir = tempRun()

  try {
    const queue = makeQueue([], {
      context: { declared: undefined, baselineDir: '/b' },
    })

    delete queue.context.declared

    const summary = analyzeRun(queue, runDir)

    expect(summary.totals.jobs).toBe(0)
    expect(summary.declared).toEqual([])
    expect(summary.verdict).toBe('réussi')
    expect(summary.differences).toEqual([])
    expect(summary.failures).toEqual([])
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})
