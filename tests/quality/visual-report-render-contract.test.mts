import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { analyzeRun, renderMarkdown, writeReport } from './visual/report.mts'

import type { VisualJob, VisualQueue } from './visual/report.mts'

function job(overrides?: Partial<VisualJob>): VisualJob {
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

it('renders a complete successful report and returns nothing-to-do guidance', () => {
  const runDir = tempRun()

  try {
    const queue = makeQueue([job()], {
      impact: {
        skipped: ['home'],
        full: true,
        fullReasons: ['impact unknown', 'config changed'],
      },
    })
    const summary = analyzeRun(queue, runDir)

    const view = renderMarkdown(summary)

    expect(view).toContain('# Validation visuelle — réussi')
    expect(view).toContain('- Mode : complète')
    expect(view).toContain('- Référence : `abcdef012345` (main)')
    expect(view).toContain('aucune')
    expect(view).toContain('1 réussi')
    expect(view).toContain('Captures comparées : 1')
    expect(view).toContain('écrans prouvés inchangés : 1')
    expect(view).toContain(
      '- Version complète : impact unknown ; config changed',
    )
    expect(view).toContain('- Rien à faire : aucun écart non déclaré.')
    expect(view.endsWith('\n')).toBe(true)
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('renders differences, failures, flaky and unreferenced sections', () => {
  const runDir = tempRun()

  try {
    mkdirSync(join(runDir, 'logs'), { recursive: true })
    writeFileSync(
      join(runDir, 'logs', 'job-1.log'),
      'TimeoutError: waiting for selector\n',
    )

    const queue = makeQueue([
      job({
        status: 'failed',
        results: [
          { status: 'écart', image: 'home.png', changedPixels: 99 },
          { status: 'sans-référence', image: 'ghost.png' },
        ],
        history: [{ status: 'failed', classification: 'timeout', seconds: 1 }],
      }),
      job({
        id: 'job-2',
        status: 'passed',
        history: [
          { status: 'failed', classification: 'timeout', seconds: 1 },
          { status: 'passed', seconds: 1 },
        ],
      }),
    ])
    const summary = analyzeRun(queue, runDir)

    const view = renderMarkdown(summary)

    expect(view).toContain('# Validation visuelle — échec')
    expect(view).toContain('## Écarts de pixels')
    expect(view).toContain('**non déclaré**')
    expect(view).toContain('99 px')
    expect(view).toContain('## Échecs')
    expect(view).toContain('`job-1`')
    expect(view).toContain('TimeoutError: waiting for selector')
    expect(view).toContain('journal : ' + join(runDir, 'logs', 'job-1.log'))
    expect(view).toContain(
      'relancer seul : `pnpm --dir tests/quality run visual diagnose',
    )
    expect(view).toContain('## Instables (réussis après nouvelle tentative)')
    expect(view).toContain('## Sans référence')
    expect(view).toContain('ghost.png')
    expect(view).toContain(
      'Relancer seulement les échecs : `pnpm --dir tests/quality run visual retry`',
    )
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('limits differences to 60 lines and suggests resume when incomplete', () => {
  const runDir = tempRun()

  try {
    const results = Array.from({ length: 65 }, (_entry, index) => ({
      status: 'écart',
      image: `img-${index}.png`,
      changedPixels: 1000 - index,
    }))
    const queue = makeQueue([
      job({ results }),
      job({ id: 'pending', status: 'pending', images: [], history: [] }),
    ])
    const summary = analyzeRun(queue, runDir)

    const view = renderMarkdown(summary)

    expect(view).toContain('img-0.png')
    expect(view).toContain('img-59.png')
    expect(view).not.toContain('img-60.png')
    expect(view).toContain('… 5 autres (voir summary.json)')
    expect(view).toContain(
      '- Reprendre : `pnpm --dir tests/quality run visual resume`',
    )
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('suggests declaring a visual change when only undeclared differences remain', () => {
  const runDir = tempRun()

  try {
    const queue = makeQueue([
      job({
        results: [{ status: 'écart', image: 'home.png', changedPixels: 5 }],
      }),
    ])
    const summary = analyzeRun(queue, runDir)

    const view = renderMarkdown(summary)

    expect(view).toContain('Corriger l’écart')
    expect(view).toContain('Visual-change: <suite>')
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('writes summary.json and summary.md into the run directory', () => {
  const runDir = tempRun()

  try {
    const queue = makeQueue([
      job({
        results: [{ status: 'écart', image: 'home.png', changedPixels: 10 }],
      }),
    ])

    const { summary, markdown } = writeReport(queue, runDir)

    expect(existsSync(join(runDir, 'summary.json'))).toBe(true)
    expect(existsSync(join(runDir, 'summary.md'))).toBe(true)

    const stored: unknown = JSON.parse(
      readFileSync(join(runDir, 'summary.json'), 'utf8'),
    )

    expect(stored).toEqual(summary)
    expect(readFileSync(join(runDir, 'summary.md'), 'utf8')).toBe(markdown)
    expect(markdown).toContain('# Validation visuelle — échec')
    expect(summary.differences[0]).toMatchObject({
      suite: 'login',
      image: 'home.png',
      changedPixels: 10,
      declared: false,
    })
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('keeps declared differences out of the undeclared count', () => {
  const runDir = tempRun()

  try {
    const queue = makeQueue(
      [
        job({
          results: [{ status: 'écart', image: 'home.png', changedPixels: 10 }],
        }),
      ],
      { context: { declared: ['login'] } },
    )

    const { summary, markdown } = writeReport(queue, runDir)

    expect(summary.undeclared).toBe(0)
    expect(summary.verdict).toBe('réussi')

    if (summary.differences[0] === undefined) {
      throw new Error('Missing declared difference')
    }

    expect(summary.differences[0].declared).toBe(true)
    expect(markdown).toContain('- Suites déclarées (Visual-change) : login')
    expect(markdown).toContain('déclaré')
    expect(markdown).toContain('- Rien à faire : aucun écart non déclaré.')
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})

it('handles missing history classifications, log files and results', () => {
  const runDir = tempRun()

  try {
    mkdirSync(join(runDir, 'logs'))
    writeFileSync(join(runDir, 'logs', 'no-error.log'), 'operation completed\n')

    const queue = makeQueue(
      [
        job({
          id: 'missing-log',
          status: 'failed',
          history: [],
          results: undefined,
        }),
        job({
          id: 'no-error',
          status: 'failed',
          history: [{ status: 'failed' }],
        }),
        job({
          id: 'reference',
          source: 'reference',
          images: ['reference.png'],
        }),
      ],
      {
        context: { mode: 'short' },
        impact: { full: true, fullReasons: ['new fixture'] },
      },
    )
    const summary = analyzeRun(queue, runDir)

    expect(summary.failures).toHaveLength(2)
    expect(
      summary.failures.map((failure) => ({
        error: failure.error,
        classification: failure.classification,
        missing: failure.missing,
      })),
    ).toEqual([
      { error: '', classification: 'inconnu', missing: [] },
      { error: '', classification: 'inconnu', missing: [] },
    ])
    expect(summary.totals.images).toBe(2)

    const view = renderMarkdown(summary)

    expect(view).toContain('courte (écrans impactés)')
    expect(view).toContain('Version complète : new fixture')
    expect(view).toContain('voir le journal')
  } finally {
    rmSync(runDir, { recursive: true, force: true })
  }
})
