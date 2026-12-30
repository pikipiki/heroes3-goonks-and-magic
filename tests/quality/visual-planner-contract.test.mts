import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'

const hooks = vi.hoisted(() => ({
  cache: vi.fn(),
  changes: vi.fn(),
  base: vi.fn(),
  fingerprint: vi.fn(),
  suites: vi.fn(),
  tooling: vi.fn(),
}))

vi.mock('../../work/browser-tests/material-screen-cases.mjs', () => ({
  screenCases: [],
  supplementalScreenSuites: {},
}))
vi.mock('./visual/matrix-plan.mjs', () => ({
  engines: ['chromium', 'webkit'],
  languages: ['fr', 'en'],
  matrixSuites: ['demo', 'extra'],
  screenInventory: () => ({ demo: ['alpha', 'beta'], extra: ['gamma'] }),
  suiteFormats: (suite: string) => ({
    phone: {
      screens: suite === 'demo' ? ['alpha', 'beta'] : ['gamma'],
      widths: [320, 400],
    },
  }),
  screenGroups: (screens: string[]) =>
    screens.length ? [{ screens, suffix: '' }] : [],
  imageFile: (
    engine: string,
    screen: string,
    language: string,
    width: number,
  ) => `matrix-after-${engine}-${screen}-${language}-${width}.png`,
}))
vi.mock('./visual/workspace.mjs', () => ({
  cacheRoot: hooks.cache,
  captureFingerprint: hooks.fingerprint,
  fileChanges: hooks.changes,
  resolveBase: hooks.base,
}))
vi.mock('./visual/tooling-graph.mjs', () => ({
  classifyTooling: () => 'neutral',
  externalInputs: [],
  caseModuleSuites: hooks.suites,
  toolingIndex: hooks.tooling,
}))

import { loadCompleteMap, planRun, rebuildMap } from './visual/planner.mjs'

const directories: string[] = []

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

function fixture(): { root: string; fingerprint: string; baseline: string } {
  vi.clearAllMocks()

  const root = mkdtempSync(join(tmpdir(), 'planner-contract-'))

  directories.push(root)
  hooks.cache.mockReturnValue(root)
  hooks.base.mockReturnValue({ sha: 'current' })
  hooks.fingerprint.mockReturnValue('fingerprint')
  hooks.changes.mockReturnValue([])
  hooks.suites.mockResolvedValue({})
  hooks.tooling.mockReturnValue({})

  const fingerprint = join(root, 'baseline', 'fingerprint')

  return { root, fingerprint, baseline: join(fingerprint, 'current') }
}

function images(screen: string): string[] {
  return ['chromium', 'webkit'].flatMap((engine) =>
    ['fr', 'en'].flatMap((language) =>
      [320, 400].map(
        (width) => `matrix-after-${engine}-${screen}-${language}-${width}.png`,
      ),
    ),
  )
}

function dependencyFile(
  dir: string,
  suite: string,
  image: string,
  path: string,
): void {
  write(
    join(dir, suite, 'deps-' + image.replace(/\.png$/, '.json')),
    JSON.stringify({ files: [path], tokens: ['badge'] }),
  )
}

function seedMap(dir: string): ReturnType<typeof rebuildMap> {
  for (const [suite, screen, path] of [
    ['demo', 'alpha', 'web/a.mjs'],
    ['demo', 'beta', 'web/b.mjs'],
    ['extra', 'gamma', 'web/g.mjs'],
  ]) {
    if (suite === undefined) {
      throw new Error('Missing capture suite')
    }

    if (screen === undefined) {
      throw new Error('Missing capture screen')
    }

    if (path === undefined) {
      throw new Error('Missing dependency path')
    }

    for (const image of images(screen)) dependencyFile(dir, suite, image, path)
  }

  return rebuildMap(dir, { revision: 'seed' })
}

afterEach(() => {
  vi.restoreAllMocks()

  for (const root of directories.splice(0))
    rmSync(root, { force: true, recursive: true })
})
it('builds maps only from dependency records and excludes incomplete known screens', () => {
  const { baseline } = fixture()

  expect(loadCompleteMap(baseline)).toBeNull()
  expect(() => rebuildMap(baseline, {})).toThrow()

  mkdirSync(baseline, { recursive: true })
  write(join(baseline, 'loose.txt'), 'not a directory')
  write(join(baseline, 'demo', 'readme.txt'), 'not dependency JSON')

  for (const image of images('alpha'))
    dependencyFile(baseline, 'demo', image, 'web/a.mjs')

  dependencyFile(
    baseline,
    'demo',
    required(images('beta')[0], 'beta image'),
    'web/b.mjs',
  )

  const map = rebuildMap(baseline, { revision: 'fixture' })

  if (map.screens['demo/alpha'] === undefined) {
    throw new Error('Missing alpha screen')
  }

  if (map.screens['demo/beta'] === undefined) {
    throw new Error('Missing beta screen')
  }

  expect(map.revision).toBe('fixture')
  expect(map.screens['demo/alpha'].variants).toBe(8)
  expect(map.screens['demo/beta'].variants).toBe(1)

  map.screens['demo/unlisted'] = { ...map.screens['demo/alpha'], variants: 0 }
  write(join(baseline, 'dependency-map.json'), JSON.stringify(map))

  const opened = loadCompleteMap(baseline)

  if (opened === null) {
    throw new Error('Missing dependency map')
  }

  expect([...opened.screens.keys()]).toEqual(['demo/alpha', 'demo/unlisted'])
})
it('schedules paired capture jobs for missing baselines and only candidate jobs for cached references', async () => {
  const { root, baseline } = fixture()
  const options = {
    mode: 'full',
    base: 'reference',
    filters: {
      suites: ['demo'],
      screens: ['alpha'],
      widths: [320],
      languages: ['fr'],
      engines: ['chromium'],
    },
  }
  const planned = await planRun(root, options)

  expect(planned.impact.full).toBe(true)
  expect(planned.jobs.map((job) => job.source)).toEqual([
    'reference',
    'candidate',
  ])

  if (planned.jobs[0] === undefined) {
    throw new Error('Missing reference job')
  }

  if (planned.jobs[1] === undefined) {
    throw new Error('Missing comparison job')
  }

  expect(planned.jobs[1].needs).toEqual([planned.jobs[0].id])

  write(join(baseline, 'demo', 'matrix-after-chromium-alpha-fr-320.png'), '')

  const cached = await planRun(root, options)

  expect(cached.jobs.map((job) => job.source)).toEqual(['candidate'])

  if (cached.jobs[0] === undefined) {
    throw new Error('Missing cached job')
  }

  expect(cached.jobs[0].needs).toEqual([])

  const unfiltered = await planRun(root, { mode: 'full' })

  expect(unfiltered.impact.screens).toEqual({
    'demo/alpha': ['version complète'],
    'demo/beta': ['version complète'],
    'extra/gamma': ['version complète'],
  })
  expect(unfiltered.jobs.length).toBeGreaterThan(cached.jobs.length)
})
it('uses full impact when there is no reference dependency map or usable fallback', async () => {
  const { root, fingerprint, baseline } = fixture()
  const first = await planRun(root, { mode: 'auto', filters: { suites: [] } })

  expect(first.impact.full).toBe(true)
  expect(first.impact.fullReasons[0]).toContain('aucune carte')

  mkdirSync(baseline, { recursive: true })
  mkdirSync(join(fingerprint, 'invalid'))

  const second = await planRun(root, { mode: 'auto' })

  expect(second.impact.full).toBe(true)
  expect(second.impact.changedFiles).toEqual([])
  expect(hooks.changes.mock.calls).toEqual([])
})
it('computes changed and skipped screens from actual dependency records for the selected revision', async () => {
  const { root, baseline } = fixture()

  seedMap(baseline)
  hooks.changes.mockReturnValue([
    { path: 'web/b.mjs', before: 'old', after: 'new' },
  ])

  const planned = await planRun(root, { mode: 'auto' })

  expect(planned.impact.full).toBe(false)
  expect(planned.impact.mapSha).toBe('current')
  expect(planned.impact.changedFiles).toEqual(['web/b.mjs'])
  expect(planned.impact.skipped).toEqual(['demo/alpha', 'extra/gamma'])
  expect(planned.jobs.every((job) => job.screens.join(',') === 'beta')).toBe(
    true,
  )
})
it('chooses newest usable fallback and reconciles both working and reference changes', async () => {
  const { root, fingerprint } = fixture()
  const older = join(fingerprint, 'older')
  const recent = join(fingerprint, 'recent')

  seedMap(older)
  seedMap(recent)
  utimesSync(join(older, 'dependency-map.json'), 100, 100)
  utimesSync(join(recent, 'dependency-map.json'), 200, 200)
  hooks.changes
    .mockReturnValueOnce([{ path: 'web/b.mjs', before: 'old', after: 'new' }])
    .mockReturnValueOnce([{ path: 'web/a.mjs', before: 'old', after: 'new' }])

  const log = vi.fn()
  const planned = await planRun(root, { mode: 'auto', log })

  expect(planned.impact.mapSha).toBe('recent')
  expect(hooks.changes).toHaveBeenCalledWith(root, 'recent')
  expect(hooks.changes).toHaveBeenCalledWith(root, 'recent', 'current')
  expect(planned.impact.changedFiles).toEqual(['web/b.mjs', 'web/a.mjs'])
  expect(planned.impact.skipped).toEqual(['extra/gamma'])
  expect(log).toHaveBeenCalledWith(expect.stringContaining('réutilisée'))
})
