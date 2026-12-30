import { vi } from 'vitest'
import { parseVisualRecord } from './g2-evidence.mjs'
import { required } from '../../src/browser/required-value.mts'

import type { Mock } from 'vitest'
import type {
  ProofChecks,
  ProofRegistry,
  ProofReview,
  ProofRun,
  Variant,
  runCoverage,
} from './g2-coverage.mjs'

export const published = 'a'.repeat(40)
export const older = 'b'.repeat(40)
export const absent = 'c'.repeat(40)
export const online = 'd'.repeat(40)
export const registry: ProofRegistry = {
  sources: ['web'],
  reviews: [],
  comparators: { matrix: ['tests/quality/pixels.mjs'] },
  pages: {
    menus: {
      job: 'Verify hosted',
      step: 'Compare menus',
      suite: 'menus',
      comparator: 'matrix',
    },
    engine: {
      job: 'Verify hosted',
      step: 'Compare menus',
      sources: ['mod', 'tests/engine.mjs'],
    },
  },
  witnesses: [
    { name: 'alerts', script: 'alerts-compare' },
    { name: 'banner', script: 'banner', sources: ['mod'] },
  ],
  variants: [
    { entry: 'menu', variant: 'Open', proofs: [{ pages: 'menus' }] },
    {
      entry: 'menu',
      variant: 'Alerts',
      proofs: [{ pages: 'menus' }, { replay: 'alerts' }],
    },
  ],
}
export const catalogue: readonly Variant[] = [
  { entry: 'menu', variant: 'Open' },
  { entry: 'menu', variant: 'Alerts' },
]
export const pagesRun: (
  id: number,
  sha: string,
  conclusion: string,
  declared?: string,
) => ProofRun & { readonly log: string; readonly conclusion: string } = (
  number,
  sha,
  conclusion,
  declared = 'none',
) => ({
  id: number,
  sha,
  conclusion,
  log: `job\tstep\t2026-12-22T19:12:41.61Z Visual reference: ${online}\njob\tstep\t2026-12-22T19:12:41.62Z Declared visual changes: ${declared}\n`,
  jobs: [
    {
      id: number * 10,
      name: 'Verify hosted',
      steps: [{ name: 'Compare menus', conclusion }],
    },
  ],
})
export const replayRun: (
  id: number,
  sha: string,
  conclusion: string,
) => Omit<ProofRun, 'evidence'> & {
  readonly evidence: { mode: string; reference: string; candidate: string }
} = (number, sha, conclusion) => ({
  id: number,
  sha,
  evidence: { mode: 'published', reference: online, candidate: sha },
  jobs: [{ name: 'added / Replay alerts', conclusion, steps: [] }],
})
export const isFresh: (sha: string) => boolean = (sha) => sha === published
export const context: ProofChecks & {
  readonly reviews: readonly ProofReview[]
} = {
  isFresh,
  revision: published,
  reviews: [],
  readRecord: ({ log }) => parseVisualRecord(log),
  compareContent: () => 'different',
}

export function fakeCommands(
  runs: readonly ProofRun[],
): Mock<(command: string, args: readonly string[]) => string> {
  return vi.fn((command: string, args: readonly string[]) => {
    if (command === 'gh' && args[0] === 'run') {
      const { log } = required(
        runs.find(({ jobs }) => jobs.some((job) => job.id === Number(args[3]))),
        'job log',
      )
      if (!log) throw new Error('log expired')
      return log
    }
    if (command === 'gh') {
      const path = required(
        required(args[1], 'API URL').split('/actions/')[1],
        'actions path',
      )
      const jobs = path.match(/^runs\/(\d+)\/jobs/u)
      if (jobs)
        return JSON.stringify({
          jobs: required(
            runs.find((run) => run.id === Number(jobs[1])),
            'jobs run',
          ).jobs,
        })
      const single = path.match(/^runs\/(\d+)$/u)
      const describeRun: (run: ProofRun) => {
        id: number
        head_sha: string
        conclusion: string | undefined
      } = (run) => ({
        id: run.id,
        head_sha: run.sha,
        conclusion: run.conclusion,
      })
      if (single)
        return JSON.stringify(
          describeRun(
            required(
              runs.find((run) => run.id === Number(single[1])),
              'single run',
            ),
          ),
        )
      return JSON.stringify({
        workflow_runs: path.includes('pages.yml')
          ? runs.slice(0, 1).map(describeRun)
          : [],
      })
    }
    if (command === 'sh') {
      const { evidence } = required(
        runs.find((run) => run.id === Number(args.at(-1))),
        'evidence run',
      )
      if (!evidence) throw new Error('no valid artifacts found')
      return JSON.stringify(evidence)
    }
    if (args[0] === 'rev-parse') return `${published}\n`
    if (args.includes(absent)) throw new Error('unknown revision')
    if (
      args[0] === 'cat-file' &&
      required(args[2], 'object name').startsWith(older)
    )
      throw new Error('not fetched yet')
    if (
      args[0] === 'cat-file' &&
      required(args[2], 'object name').startsWith(absent)
    )
      throw new Error('not fetched yet')
    if (
      args[0] === 'diff' &&
      !args.slice(2, 4).every((sha) => sha === published)
    )
      throw new Error('sources differ')
    return ''
  })
}
export const readJson: Parameters<typeof runCoverage>[2] = (path) =>
  path.endsWith('g2-proofs.json')
    ? registry
    : { screens: [{ id: 'menu', variants: ['Open', 'Alerts'] }] }
