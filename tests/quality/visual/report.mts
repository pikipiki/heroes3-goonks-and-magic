import { required } from '../../../src/browser/required-value.mts'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { VisualJob, VisualQueue, VisualSummary } from './report.types.mts'
export type { VisualJob, VisualQueue } from './report.types.mts'

function lastFailure(
  job: VisualJob,
): Partial<VisualJob['history'][number]> | undefined {
  return [...job.history].reverse().find((entry) => entry.status === 'failed')
}

function firstErrorLine(logFile: string): string {
  if (!existsSync(logFile)) return ''

  const lines = readFileSync(logFile, 'utf8').split('\n')
  const index = lines.findLastIndex((line) =>
    /(Error|assert|Timeout|failed|closed)/i.test(line),
  )

  return index >= 0
    ? required(lines[index], 'error line').trim().slice(0, 300)
    : ''
}

function diagnoseCommand(job: VisualJob): string {
  const parts = [
    'pnpm --dir tests/quality run visual diagnose',
    `--suite ${job.suite}`,
    `--screen ${job.screens.join(',')}`,
    `--engine ${job.engine}`,
    `--lang ${job.language}`,
    `--width ${job.width}`,
  ]

  return parts.join(' ')
}

function collectDifferences(
  queue: VisualQueue,
  runDir: string,
  isDeclaredVisualChange: (suite: string) => boolean,
): Pick<VisualSummary, 'differences' | 'unreferenced'> {
  const differences = []
  const unreferenced = []
  for (const job of queue.jobs) {
    for (const result of job.results ?? []) {
      if (result.status === 'écart') {
        differences.push({
          suite: job.suite,
          image: result.image,
          changedPixels: result.changedPixels,
          declared: isDeclaredVisualChange(job.suite),
          diff: join(runDir, 'differences', job.suite, result.image),
          expected: join(queue.context.baselineDir, job.suite, result.image),
          actual: join(runDir, 'actual', job.suite, result.image),
          job: job.id,
        })
      }

      if (result.status === 'sans-référence')
        unreferenced.push({ suite: job.suite, image: result.image })
    }
  }

  return { differences, unreferenced }
}

function collectFailures(
  jobs: VisualJob[],
  runDir: string,
): VisualSummary['failures'] {
  return jobs
    .filter((job) => job.status === 'failed')
    .map((job) => {
      const failure = lastFailure(job) ?? {}
      const log = join(runDir, 'logs', `${job.id}.log`)

      return {
        job: job.id,
        source: job.source,
        classification: failure.classification ?? 'inconnu',
        attempts: job.attempts,
        error: firstErrorLine(log),
        missing: failure.missing ?? [],
        log,
        retry: diagnoseCommand(job),
      }
    })
}

function collectFlaky(jobs: VisualJob[]): VisualSummary['flaky'] {
  return jobs
    .filter(
      (job) =>
        job.status === 'passed' &&
        job.history.some((entry) => entry.status === 'failed'),
    )
    .map((job) => ({
      job: job.id,
      classifications: job.history
        .filter((entry) => entry.status === 'failed')
        .map((entry) => entry.classification),
    }))
}

function blockingVerdict(
  count: (status: string) => number,
): 'incomplet' | 'échec' {
  return count('pending') + count('running') ? 'incomplet' : 'échec'
}

export function analyzeRun(queue: VisualQueue, runDir: string): VisualSummary {
  const declaredSuites = queue.context.declared ?? []

  const isDeclaredVisualChange: (suite: string) => boolean = (suite) =>
    declaredSuites.includes(suite)

  const jobs = queue.jobs

  const count: (status: string) => number = (status) =>
    jobs.filter((job) => job.status === status).length

  const { differences, unreferenced } = collectDifferences(
    queue,
    runDir,
    isDeclaredVisualChange,
  )
  const failures = collectFailures(jobs, runDir)
  const flaky = collectFlaky(jobs)
  const seconds = jobs
    .flatMap((job) => job.history)
    .reduce((total, entry) => total + (entry.seconds ?? 0), 0)
  const undeclared = differences.filter(({ declared }) => !declared)
  const blocking =
    undeclared.length + failures.length + count('pending') + count('running')

  return {
    run: runDir,
    mode: queue.context.mode,
    base: queue.context.base,
    declared: declaredSuites,
    verdict: blocking ? blockingVerdict(count) : 'réussi',
    totals: {
      jobs: jobs.length,
      passed: count('passed'),
      failed: count('failed'),
      skipped: count('skipped'),
      pending: count('pending') + count('running'),
      images: jobs.reduce(
        (total, job) =>
          total + (job.source === 'candidate' ? job.images.length : 0),
        0,
      ),
      skippedScreens: queue.impact.skipped.length,
      browserSeconds: Math.round(seconds),
    },
    impact: queue.impact,
    differences: differences.sort(
      (left, right) => right.changedPixels - left.changedPixels,
    ),
    undeclared: undeclared.length,
    unreferenced,
    failures,
    flaky,
  }
}

export function renderMarkdown(summary: VisualSummary): string {
  const lines = [
    `# Validation visuelle — ${summary.verdict}`,
    '',
    `- Mode : ${summary.mode === 'short' ? 'courte (écrans impactés)' : 'complète'}`,
    `- Référence : \`${summary.base.sha.slice(0, 12)}\` (${summary.base.source})`,
    `- Suites déclarées (Visual-change) : ${summary.declared.join(', ') || 'aucune'}`,
    `- Jobs : ${summary.totals.passed} réussis, ${summary.totals.failed} en échec, ${summary.totals.skipped} sautés, ${summary.totals.pending} en attente sur ${summary.totals.jobs}`,
    `- Captures comparées : ${summary.totals.images} · écrans prouvés inchangés : ${summary.totals.skippedScreens} · temps navigateur : ${summary.totals.browserSeconds} s`,
  ]
  if (summary.impact.full) {
    lines.push(`- Version complète : ${summary.impact.fullReasons.join(' ; ')}`)
  }

  if (summary.differences.length) {
    lines.push('', '## Écarts de pixels', '')
    for (const difference of summary.differences.slice(0, 60)) {
      lines.push(
        `- ${difference.declared ? 'déclaré' : '**non déclaré**'} · ${difference.suite} · \`${difference.image}\` · ${difference.changedPixels} px · [diff](${difference.diff})`,
      )
    }

    if (summary.differences.length > 60)
      lines.push(
        `- … ${summary.differences.length - 60} autres (voir summary.json)`,
      )
  }

  if (summary.failures.length) {
    lines.push('', '## Échecs', '')
    for (const failure of summary.failures) {
      lines.push(
        `- \`${failure.job}\` · ${failure.classification} · ${failure.attempts} tentative(s)`,
        `  - ${failure.error || 'voir le journal'}`,
        `  - journal : ${failure.log}`,
        `  - relancer seul : \`${failure.retry}\``,
      )
    }
  }

  if (summary.flaky.length) {
    lines.push('', '## Instables (réussis après nouvelle tentative)', '')
    for (const { job, classifications } of summary.flaky) {
      lines.push(`- \`${job}\` · ${classifications.join(', ')}`)
    }
  }

  if (summary.unreferenced.length) {
    lines.push('', '## Sans référence', '')
    for (const { suite, image } of summary.unreferenced.slice(0, 20))
      lines.push(`- ${suite} · \`${image}\``)
  }

  lines.push('', '## Prochaine étape', '')
  if (summary.verdict === 'incomplet')
    lines.push('- Reprendre : `pnpm --dir tests/quality run visual resume`')
  else if (summary.failures.length)
    lines.push(
      '- Relancer seulement les échecs : `pnpm --dir tests/quality run visual retry`',
    )
  else if (summary.undeclared)
    lines.push(
      '- Corriger l’écart, ou déclarer la suite avec une ligne `Visual-change: <suite>` dans le commit.',
    )
  else lines.push('- Rien à faire : aucun écart non déclaré.')

  return lines.join('\n') + '\n'
}

export function writeReport(
  queue: VisualQueue,
  runDir: string,
): { summary: VisualSummary; markdown: string } {
  const summary = analyzeRun(queue, runDir)
  writeFileSync(
    join(runDir, 'summary.json'),
    JSON.stringify(summary, null, 2) + '\n',
  )
  const markdown = renderMarkdown(summary)
  writeFileSync(join(runDir, 'summary.md'), markdown)

  return { summary, markdown }
}
