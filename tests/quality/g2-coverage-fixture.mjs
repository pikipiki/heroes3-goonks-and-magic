import { vi } from 'vitest'

export const published = 'a'.repeat(40)
export const older = 'b'.repeat(40)
export const absent = 'c'.repeat(40)
export const online = 'd'.repeat(40)
export const registry = {
  sources: ['web'],
  pages: { menus: { job: 'Verify hosted', step: 'Compare menus' } },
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
export const catalogue = [
  { entry: 'menu', variant: 'Open' },
  { entry: 'menu', variant: 'Alerts' },
]
export const pagesRun = (number, sha, conclusion) => ({
  id: number,
  sha,
  jobs: [
    { name: 'Verify hosted', steps: [{ name: 'Compare menus', conclusion }] },
  ],
})
export const replayRun = (number, sha, conclusion) => ({
  id: number,
  sha,
  evidence: { mode: 'published', reference: online, candidate: sha },
  jobs: [{ name: 'added / Replay alerts', conclusion, steps: [] }],
})
export const isFresh = (sha) => sha === published
export const context = { isFresh, revision: published }

export function fakeCommands(runs) {
  return vi.fn((command, args) => {
    if (command === 'gh') {
      const path = args[1].split('/actions/')[1]
      const jobs = path.match(/^runs\/(\d+)\/jobs/u)
      if (jobs)
        return JSON.stringify({
          jobs: runs.find((run) => run.id === Number(jobs[1])).jobs,
        })
      const single = path.match(/^runs\/(\d+)$/u)
      const describeRun = (run) => ({ id: run.id, head_sha: run.sha })
      if (single)
        return JSON.stringify(
          describeRun(runs.find((run) => run.id === Number(single[1]))),
        )
      return JSON.stringify({
        workflow_runs: path.includes('pages.yml')
          ? runs.slice(0, 1).map(describeRun)
          : [],
      })
    }
    if (command === 'sh') {
      const { evidence } = runs.find((run) => run.id === Number(args.at(-1)))
      if (!evidence) throw new Error('no valid artifacts found')
      return JSON.stringify(evidence)
    }
    if (args[0] === 'rev-parse') return `${published}\n`
    if (args.includes(absent)) throw new Error('unknown revision')
    if (args[0] === 'cat-file' && args[2].startsWith(older))
      throw new Error('not fetched yet')
    if (args[0] === 'cat-file' && args[2].startsWith(absent))
      throw new Error('not fetched yet')
    if (args[0] === 'diff' && args[2] !== published)
      throw new Error('sources differ')
    return ''
  })
}
export const readJson = (path) =>
  path.endsWith('g2-proofs.json')
    ? registry
    : { screens: [{ id: 'menu', variants: ['Open', 'Alerts'] }] }
