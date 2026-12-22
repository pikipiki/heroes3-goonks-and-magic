import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  coverVariants,
  observeControl,
  resolveControl,
  runCoverage,
} from './g2-coverage.mjs'

const published = 'a'.repeat(40)
const older = 'b'.repeat(40)
const absent = 'c'.repeat(40)
const registry = {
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
const catalogue = [
  { entry: 'menu', variant: 'Open' },
  { entry: 'menu', variant: 'Alerts' },
]
const pagesRun = (number, sha, conclusion) => ({
  id: number,
  sha,
  jobs: [
    { name: 'Verify hosted', steps: [{ name: 'Compare menus', conclusion }] },
  ],
})
const replayRun = (number, sha, conclusion) => ({
  id: number,
  sha,
  jobs: [{ name: 'added / Replay alerts', conclusion, steps: [] }],
})
const isFresh = (sha) => sha === published

describe('G2 variant coverage', () => {
  it('accepts a variant only when each declared control is green on the same sources', () => {
    const runs = [
      replayRun(3, published, 'success'),
      pagesRun(2, published, 'success'),
    ]
    const result = coverVariants({ catalogue, registry, runs, isFresh })
    expect(result.ok).toBe(true)
    expect(result.counts).toEqual({ proven: 2, stale: 0, missing: 0 })
  })
  it('separates stale proofs, absent proofs and variants without a control', () => {
    const extra = [...catalogue, { entry: 'menu', variant: 'New' }]
    const runs = [pagesRun(2, older, 'success')]
    const result = coverVariants({ catalogue: extra, registry, runs, isFresh })
    expect(result.ok).toBe(false)
    expect(result.variants.map(({ status }) => status)).toEqual([
      'stale',
      'missing',
      'missing',
    ])
  })
  it('rejects declared variants that left the catalogue', () => {
    const runs = [pagesRun(2, published, 'success')]
    const result = coverVariants({
      catalogue: catalogue.slice(0, 1),
      registry,
      runs,
      isFresh,
    })
    expect(result).toMatchObject({ ok: false, unknown: ['menu / Alerts'] })
  })
  it('lets the newest conclusive run decide and ignores skipped steps', () => {
    const control = resolveControl(registry, { pages: 'menus' })
    const green = pagesRun(1, published, 'success')
    const skipped = pagesRun(3, published, 'skipped')
    const red = pagesRun(2, published, 'failure')
    expect(observeControl(control, [skipped, green], isFresh)).toMatchObject({
      status: 'proven',
      run: 1,
    })
    expect(observeControl(control, [skipped, red, green], isFresh)).toEqual({
      status: 'missing',
      run: 2,
      sha: published,
      conclusion: 'failure',
    })
    expect(
      observeControl(
        control,
        [pagesRun(5, older, 'failure'), pagesRun(4, older, 'success')],
        isFresh,
      ),
    ).toEqual({ status: 'stale', run: 4, sha: older })
  })
  it('refuses controls that are not declared', () => {
    expect(() => resolveControl(registry, { pages: 'other' })).toThrow(
      'Unknown Pages control',
    )
    expect(() => resolveControl(registry, { replay: 'other' })).toThrow(
      'Unknown witness',
    )
    expect(resolveControl(registry, { replay: 'banner' }).sources).toEqual([
      'work/browser-tests/banner.mjs',
      'mod',
    ])
  })
})

function fakeCommands(runs) {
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
const readJson = (path) =>
  path.endsWith('g2-proofs.json')
    ? registry
    : { screens: [{ id: 'menu', variants: ['Open', 'Alerts'] }] }

describe('G2 coverage command', () => {
  it('reports each variant that still needs a run', () => {
    const runs = [
      pagesRun(2, published, 'success'),
      replayRun(3, older, 'success'),
      replayRun(4, older, 'failure'),
    ]
    const execute = fakeCommands(runs)
    const { passed, text } = runCoverage(
      ['--run', '3', '--run', '4'],
      execute,
      readJson,
    )
    expect(passed).toBe(false)
    expect(text).toContain('1 proven, 1 stale, 0 without proof')
    expect(text).toContain(
      'stale: menu / Alerts: Replay alerts (older sources, run 3, bbbbbbbb)',
    )
    expect(execute).toHaveBeenCalledWith('git', [
      'fetch',
      '--no-tags',
      '--depth=1',
      'origin',
      older,
    ])
  })
  it('names failed, absent, undeclared and unknown proofs', () => {
    const catalogueReader = (path) =>
      path.endsWith('g2-proofs.json')
        ? registry
        : { screens: [{ id: 'menu', variants: ['Open', 'New'] }] }
    const failed = runCoverage(
      ['--revision', published],
      fakeCommands([pagesRun(2, published, 'failure')]),
      catalogueReader,
    )
    expect(failed.text).toContain('Compare menus (failure, run 2, aaaaaaaa)')
    expect(failed.text).toContain('missing: menu / New: no declared control')
    expect(failed.text).toContain('not in catalogue: menu / Alerts')
    const none = runCoverage(
      [],
      fakeCommands([pagesRun(2, absent, 'skipped')]),
      readJson,
    )
    expect(none.text).toContain('Replay alerts (no run)')
  })
  it('treats a revision that cannot be fetched as stale', () => {
    const { text } = runCoverage(
      ['--json'],
      fakeCommands([pagesRun(2, absent, 'success')]),
      readJson,
    )
    expect(JSON.parse(text)).toMatchObject({
      revision: published,
      ok: false,
      counts: { proven: 0, stale: 1, missing: 1 },
    })
  })
  it('refuses unknown or incomplete options', () => {
    for (const args of [['--run'], ['--run', 'abc'], ['--revision'], ['-x']])
      expect(() => runCoverage(args, vi.fn(), readJson)).toThrow('Usage')
  })
})

describe('G2 coverage entry point', () => {
  const originalArgv = process.argv
  const originalExitCode = process.exitCode
  afterEach(() => {
    process.argv = originalArgv
    process.exitCode = originalExitCode
    vi.doUnmock('node:child_process')
    vi.doUnmock('node:fs')
    vi.restoreAllMocks()
    vi.resetModules()
  })
  it.each([
    ['success', undefined],
    ['failure', 1],
  ])('exits according to a %s conclusion', async (conclusion, exitCode) => {
    const runs = [
      {
        ...pagesRun(2, published, 'success'),
        jobs: [
          ...pagesRun(2, published, 'success').jobs,
          ...replayRun(2, published, conclusion).jobs,
        ],
      },
    ]
    process.argv = [
      process.execPath,
      fileURLToPath(new URL('./g2-coverage.mjs', import.meta.url)),
    ]
    process.exitCode = undefined
    vi.resetModules()
    vi.doMock('node:child_process', () => ({
      execFileSync: fakeCommands(runs),
    }))
    vi.doMock('node:fs', () => ({
      readFileSync: (url) => JSON.stringify(readJson(url.pathname)),
    }))
    const output = vi.spyOn(console, 'log').mockImplementation(() => {})
    await import('./g2-coverage.mjs')
    expect(output).toHaveBeenCalledTimes(1)
    expect(process.exitCode).toBe(exitCode)
  })
})
