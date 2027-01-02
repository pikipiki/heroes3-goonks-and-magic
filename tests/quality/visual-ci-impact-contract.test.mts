import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'

vi.mock('../../work/browser-tests/material-screen-cases.mjs', () => ({
  screenCases: [],
  supplementalScreenSuites: {},
}))
vi.mock('./visual/matrix-plan.mjs', async (importOriginal) => ({
  pagesComparisons: (await importOriginal<{ pagesComparisons: unknown }>())
    .pagesComparisons,
  engines: ['chromium', 'webkit'],
  languages: ['fr', 'en'],
  screenInventory: () => ({ demo: ['alpha', 'beta', 'gamma'] }),
  suiteFormats: () => ({
    basic: { widths: [320], screens: ['alpha', 'beta', 'gamma'] },
  }),
}))

import {
  baselineShaFile,
  outdatedReferences,
  referenceIsReusable,
  screensToCapture,
} from './visual/ci-impact.mts'

const gitOptions = [
  '-c',
  'user.name=Fixture',
  '-c',
  'user.email=fixture@example.invalid',
  '-c',
  'commit.gpgsign=false',
]
let directory: string,
  source: string,
  shallow: string,
  baseline: string,
  missing: string,
  first: string

function git(root: string, ...args: string[]): string {
  return execFileSync('git', [...gitOptions, ...args], {
    cwd: root,
    encoding: 'utf8',
  }).trim()
}

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

function commit(root: string, message: string): string {
  git(root, 'add', '.')
  git(root, 'commit', '-qm', message)

  return git(root, 'rev-parse', 'HEAD')
}

function record(
  screen: string,
  engine: string,
  lang: string,
  files: string[],
): void {
  write(
    join(baseline, `deps-matrix-after-${engine}-${screen}-${lang}-320.json`),
    JSON.stringify({ files, tokens: ['badge'] }),
  )
}

beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), 'ci-impact-contract-'))
  source = join(directory, 'origin')
  shallow = join(directory, 'shallow')
  baseline = join(directory, 'baseline')
  missing = join(directory, 'missing')
  mkdirSync(source)
  mkdirSync(missing)
  git(source, 'init', '-q', '--object-format=sha1')
  git(source, 'config', 'uploadpack.allowReachableSHA1InWant', 'true')

  for (const path of [
    'work/browser-tests/material-screen-matrix-e2e.mjs',
    'tests/quality/compare-screen-matrix.mjs',
    'tests/quality/visual/matrix-plan.mjs',
  ]) {
    write(join(source, path), '// Original generic fixture\n')
  }

  write(join(source, 'web/generic.mjs'), 'export const value = 1\n')
  first = commit(source, 'baseline')
  write(join(source, 'web/generic.mjs'), 'export const value = 2\n')
  commit(source, 'dependency change')
  git(
    directory,
    'clone',
    '-q',
    '--depth=1',
    pathToFileURL(source).href,
    shallow,
  )

  expect(
    spawnSync('git', ['cat-file', '-e', `${first}^{commit}`], { cwd: shallow })
      .status,
  ).not.toBe(0)

  write(
    join(source, 'tests/quality/visual/matrix-plan.mjs'),
    '// Generic capture tool changed\n',
  )
  commit(source, 'tooling change')
  write(join(baseline, baselineShaFile), `${first}\n`)
  write(join(baseline, 'ignored.txt'), 'not a dependency record')
  write(join(baseline, 'deps-not-json.txt'), 'not JSON')
  write(join(baseline, 'unrelated.json'), '{}')

  for (const engine of ['chromium', 'webkit']) {
    for (const lang of ['fr', 'en']) {
      record('alpha', engine, lang, ['web/generic.mjs'])
      record('gamma', engine, lang, [])
    }
  }

  record('beta', 'chromium', 'fr', [])
})
afterAll(() => {
  if (directory) rmSync(directory, { recursive: true, force: true })
})
beforeEach(() => vi.stubEnv('GOONK_VISUAL_IMPACT', '1'))
afterEach(() => vi.unstubAllEnvs())

it('returns no incremental selection when disabled or when baseline directory is absent', async () => {
  const log = vi.fn()

  vi.stubEnv('GOONK_VISUAL_IMPACT', '0')

  expect(await screensToCapture(source, 'demo', baseline, log)).toBeNull()

  vi.stubEnv('GOONK_VISUAL_IMPACT', '1')

  expect(await screensToCapture(source, 'demo', null, log)).toBeNull()
  expect(log).not.toHaveBeenCalled()
})
it('rejects missing and malformed commit metadata without assuming an unchanged baseline', async () => {
  const log = vi.fn()

  expect(await screensToCapture(source, 'demo', missing, log)).toBeNull()
  expect(log).toHaveBeenLastCalledWith(
    'Impact analysis off: the reused screenshots carry no commit.',
  )

  write(join(missing, baselineShaFile), 'invalid\n')

  expect(await screensToCapture(source, 'demo', missing, log)).toBeNull()
  expect(log).toHaveBeenLastCalledWith(
    'Impact analysis off: commit invalid is unavailable.',
  )
})
it('rejects unavailable commits even after a local-origin fetch attempt', async () => {
  const log = vi.fn()
  const unavailable = '0'.repeat(40)

  write(join(missing, baselineShaFile), `${unavailable}\n`)

  expect(await screensToCapture(shallow, 'demo', missing, log)).toBeNull()
  expect(log).toHaveBeenLastCalledWith(
    `Impact analysis off: commit ${unavailable} is unavailable.`,
  )
})
it('fetches a missing baseline from a local origin and reselects changed or incompletely measured cases', async () => {
  const log = vi.fn()

  expect(await screensToCapture(shallow, 'demo', baseline, log)).toEqual(
    new Set(['beta', 'alpha']),
  )
  expect(
    spawnSync('git', ['cat-file', '-e', `${first}^{commit}`], { cwd: shallow })
      .status,
  ).toBe(0)
  expect(log).toHaveBeenCalledWith(
    'Captured demo/beta: écran absent de la carte',
  )
  expect(log).toHaveBeenCalledWith(
    'Captured demo/alpha: fichier chargé : web/generic.mjs',
  )
  expect(log).toHaveBeenLastCalledWith(
    `2 of 3 screens captured; the others are proved unchanged since ${first.slice(0, 12)}.`,
  )
})
it('requires a complete capture when generic capture tooling changed since an existing baseline', async () => {
  const log = vi.fn()

  expect(await screensToCapture(source, 'demo', baseline, log)).toBeNull()
  expect(log).toHaveBeenCalledWith(
    'Every screen is captured: outil de capture : tests/quality/visual/matrix-plan.mjs',
  )
})

it('reuses the deployed screenshots only while the capture tools are unchanged', async () => {
  const log = vi.fn()

  expect(await referenceIsReusable(shallow, 'demo', baseline, log)).toBe(true)
  expect(log).not.toHaveBeenCalled()
  expect(await referenceIsReusable(source, 'demo', baseline, log)).toBe(false)
  expect(log).toHaveBeenLastCalledWith(
    'Reference captured again: capture tool changed: tests/quality/visual/matrix-plan.mjs',
  )

  write(join(missing, baselineShaFile), 'invalid\n')

  expect(await referenceIsReusable(source, 'demo', missing, log)).toBe(false)
  expect(log).toHaveBeenLastCalledWith(
    'Impact analysis off: commit invalid is unavailable.',
  )
})
it.each<
  [
    (
      | 'package.json'
      | 'pnpm-lock.yaml'
      | 'tests/quality/pnpm-lock.yaml'
      | 'work/browser-tests/fixture.json'
    ),
    (
      | '{"devDependencies":{"playwright-core":"2.0.0"}}'
      | 'playwright-core@2.0.0'
      | 'playwright@2.0.0'
      | '{}'
    ),
  ]
>([
  ['package.json', '{"devDependencies":{"playwright-core":"2.0.0"}}'],
  ['pnpm-lock.yaml', 'playwright-core@2.0.0'],
  ['tests/quality/pnpm-lock.yaml', 'playwright@2.0.0'],
  ['work/browser-tests/fixture.json', '{}'],
])(
  'captures the reference again when %s changes the browser or its inputs',
  async (path, content) => {
    const clone = join(directory, path.replaceAll('/', '-'))

    git(directory, 'clone', '-q', pathToFileURL(source).href, clone)
    git(clone, 'checkout', '-q', 'HEAD~1')
    write(join(clone, path), content)
    commit(clone, 'browser change')

    const log = vi.fn()

    expect(await referenceIsReusable(clone, 'demo', baseline, log)).toBe(false)
    expect(log).toHaveBeenLastCalledWith(
      `Reference captured again: capture tool changed: ${path}`,
    )
  },
)
it('captures the reference again when a file its screens asked for in vain now exists', async () => {
  const clone = join(directory, 'added-file')

  git(directory, 'clone', '-q', pathToFileURL(source).href, clone)
  git(clone, 'checkout', '-q', 'HEAD~1')
  write(join(clone, 'web/unrelated.mjs'), 'export const other = 1\n')

  const translation = 'mod/tum-era/content/translation/fixture.json'

  write(join(clone, translation), '{}')
  write(join(clone, 'README.md'), 'Fixture')
  commit(clone, 'unrelated files')

  const requested = join(directory, 'requested')

  write(join(requested, baselineShaFile), `${first}\n`)

  for (const engine of ['chromium', 'webkit'])
    for (const lang of ['fr', 'en'])
      write(
        join(requested, `deps-matrix-after-${engine}-alpha-${lang}-320.json`),
        JSON.stringify({ files: ['web/late.png'], tokens: [] }),
      )

  const log = vi.fn()

  expect(await referenceIsReusable(clone, 'demo', requested, log)).toBe(true)
  expect(
    await referenceIsReusable(clone, 'mithril-prices', requested, log),
  ).toBe(false)
  expect(log).toHaveBeenLastCalledWith(
    `Reference captured again: capture tool changed: ${translation}`,
  )

  write(join(clone, 'web/late.png'), 'late')
  commit(clone, 'late file')

  expect(await referenceIsReusable(clone, 'demo', requested, log)).toBe(false)
  expect(log).toHaveBeenLastCalledWith(
    'Reference captured again: file missing from the reused screenshots: web/late.png',
  )
})
it('names the comparisons of a Pages suite whose deployed screenshots are outdated', async () => {
  const comparison = (owner: string, folder: string): string =>
    `
      - name: Compare ${folder}
        if: matrix.suite == '${owner}'
        run: node tests/quality/compare-screen-matrix.mjs "$reference_dir" "$RUNNER_TEMP/${folder}" demo`

  const root = join(directory, 'deployed')
  const actual = join(root, 'goonk-demo', 'actual')

  mkdirSync(join(root, 'goonk-demo'), { recursive: true })
  cpSync(baseline, actual, { recursive: true })

  const log = vi.fn()

  const inspect = (
    checkout: string,
    owner: string,
    folder = 'goonk-demo',
  ): Promise<string[]> =>
    outdatedReferences(
      checkout,
      {
        workflow: comparison(owner, folder),
        artifact: 'visual-baseline-hosted',
        baselineDir: root,
      },
      log,
    )

  expect(await inspect(shallow, 'hosted')).toEqual([])
  expect(await inspect(source, 'hosted')).toEqual([actual])
  expect(await inspect(source, 'gameplay')).toEqual([])
  expect(await inspect(source, 'hosted', 'goonk-absent')).toEqual([])
})
