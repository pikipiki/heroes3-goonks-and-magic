import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  checkRecords,
  comparisonRecords,
  fingerprint,
  inherited,
  qualificationJobs,
  qualificationRun,
  partsWithSharedHostedArtifact,
  reference,
  repository,
  write,
} from './qualification-fixtures.mjs'
import { acceptQualifiedResults } from './qualification/accept-results.mjs'
import { readEvidencePin } from './qualification/reuse-rules.mjs'
import { expectedImages, pagesComparisons } from './visual/matrix-plan.mjs'

const workspace = fileURLToPath(new URL('../..', import.meta.url))

const source = (path) => readFileSync(join(workspace, path), 'utf8')

const pagesPath = '.github/workflows/pages.yml'
const jobs = partsWithSharedHostedArtifact(
  source('.github/workflows/qualify-lot.yml'),
)
const folders = pagesComparisons(source(pagesPath))

const names = (...command) =>
  execFileSync('bash', command, { cwd: workspace, encoding: 'utf8' })
    .trim()
    .split('\n')

const packagedNames = names(
  ...'tests/quality/packaged-checks.sh --list 1 2 3 classic'.split(' '),
)
const engineNames = names('tests/quality/engine-journeys.sh', '--list')
const listFolder = 'tests/quality/engine-journeys'
const engineLists = readdirSync(join(workspace, listFolder)).map(
  (name) => `${listFolder}/${name}`,
)
let sandbox
let root
let api
let pin
let artifacts

const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

const commit = (message) => {
  git('add', '.')
  git('commit', '-qm', message)

  return git('rev-parse', 'HEAD')
}

function publish(name, files) {
  const number = artifacts.length + 1
  const folder = join(sandbox, 'content', name)

  for (const [path, text] of Object.entries(files))
    write(join(folder, path), text)

  const archive = join(api, 'zip', String(number))

  mkdirSync(dirname(archive), { recursive: true })
  execFileSync('zip', ['-qr', `${archive}.zip`, '.'], { cwd: folder })

  const digest = createHash('sha256')
    .update(readFileSync(`${archive}.zip`))
    .digest('hex')

  artifacts.push({
    id: number,
    name,
    expired: false,
    digest: `sha256:${digest}`,
    workflow_run: { id: pin.run, head_sha: pin.sha },
  })
}

function publishScreens(...suites) {
  jobs.forEach((parts, job) => {
    const files = {}

    for (const part of parts) {
      const [name, shard] = part.split(':')

      if (!suites.includes(name)) continue

      const base = `${folders.get(name).folder}/actual`

      files[`${base}/baseline-sha.txt`] = `${pin.sha}\n`

      for (const image of expectedImages(name, shard))
        files[`${base}/${image}`] = image
    }

    if (Object.keys(files).length) publish(`qualified-screens-${job}`, files)
  })
}

function publishResults(changes) {
  const files = {}

  for (const record of comparisonRecords(jobs, pin.sha, changes))
    files[`compared/${record.part.replace(/[:/]/g, '-')}.json`] =
      JSON.stringify(record)

  for (const record of checkRecords(packagedNames, pin.sha, engineNames))
    files[`checked/${record.name}.json`] = JSON.stringify(record)

  publish('qualified-results', files)
}

function accept(suite, change = {}) {
  write(
    join(api, 'run.json'),
    JSON.stringify(change.run ?? qualificationRun(pin)),
  )
  write(join(api, 'jobs.json'), JSON.stringify([{ jobs: qualificationJobs }]))
  write(join(api, 'artifacts.json'), JSON.stringify([{ artifacts }]))

  const lines = []

  acceptQualifiedResults(
    root,
    {
      ...inherited,
      PATH: `${join(sandbox, 'bin')}:${process.env.PATH}`,
      FIXTURE_API: api,
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: repository,
      GOONK_SUITE: suite,
      GOONK_VISUAL_REFERENCE_SHA: reference,
      RUNNER_TEMP: join(sandbox, 'runner'),
      ...change.environment,
    },
    (line) => lines.push(line),
  )

  return lines
}

const accepted = () => {
  const folder = join(sandbox, 'runner/qualified/accepted')

  return existsSync(folder) ? readdirSync(folder).sort() : []
}

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'qualification-'))
  root = join(sandbox, 'repository')
  api = join(sandbox, 'api')
  artifacts = []
  mkdirSync(join(sandbox, 'runner'))

  for (const path of [
    pagesPath,
    'tests/quality/packaged-checks.sh',
    'tests/quality/quality-journeys.sh',
    'tests/quality/engine-journeys.sh',
    ...engineLists,
  ]) {
    mkdirSync(join(root, dirname(path)), { recursive: true })
    copyFileSync(join(workspace, path), join(root, path))
  }

  mkdirSync(join(sandbox, 'bin'))
  writeFileSync(
    join(sandbox, 'bin/gh'),
    `#!/bin/sh
for path in "$@"; do :; done
case "$path" in
  */zip) number="\${path%/zip}"; cat "$FIXTURE_API/zip/\${number##*/}.zip" ;;
  */jobs*) cat "$FIXTURE_API/jobs.json" ;;
  */artifacts*) cat "$FIXTURE_API/artifacts.json" ;;
  *) cat "$FIXTURE_API/run.json" ;;
esac
`,
    { mode: 0o755 },
  )
  execFileSync('git', ['init', '-q', root])
  git('config', 'user.email', 'fixture@example.invalid')
  git('config', 'user.name', 'Fixture')
  git('config', 'uploadpack.allowAnySHA1InWant', 'true')
  git('remote', 'add', 'origin', root)

  const { run, sha } = readEvidencePin(source(pagesPath))

  pin = { run, sha: commit('Qualified revision') }
  write(join(root, pagesPath), source(pagesPath).replaceAll(sha, pin.sha))
  write(join(root, 'MIGRATION_TYPESCRIPT.md'), 'Published\n')
  commit('Published revision')
})

afterEach(() => rmSync(sandbox, { recursive: true, force: true }))

it('accepts the hosted comparisons and restores their screenshots', () => {
  publishResults({
    'hosted-flow': { differences: 2, declared: ['hosted-flow'] },
  })

  expect(accept('hosted')[0]).toContain('other declared visual changes')
  expect(accepted()).toEqual([])

  rmSync(join(sandbox, 'runner'), { recursive: true })
  mkdirSync(join(sandbox, 'runner'))
  artifacts = []

  const shared = Object.fromEntries(
    jobs
      .flat()
      .map((part) => [part.split(':')[0], { declared: ['hosted-flow'] }]),
  )

  shared['hosted-flow'].differences = 2
  publishResults(shared)
  publishScreens('hosted-flow', 'online-login', 'online-notices')

  const lines = accept('hosted', {
    environment: { GOONK_VISUAL_CHANGES: 'hosted-flow hosted-flow' },
  })

  expect(accepted()).toEqual([
    'screens-hosted-flow',
    'screens-hosted-library',
    'screens-online-login',
    'screens-online-notices',
  ])

  for (const suite of ['hosted-alerts', 'hosted-delete'])
    expect(lines).toContainEqual(
      expect.stringContaining(`Runs again, screens-${suite}: 0 artifacts`),
    )

  const actual = join(sandbox, 'runner', folders.get('hosted-flow').folder)

  expect(
    readdirSync(join(actual, 'actual')).filter((file) => file.endsWith('.png')),
  ).toHaveLength(expectedImages('hosted-flow').length)
}, 60_000)

it('refuses incomplete, foreign or altered screenshots', () => {
  publishResults()
  publishScreens('battle-camera')

  const screens = artifacts.at(-1)
  const { folder } = folders.get('battle-camera')
  const content = join(sandbox, 'content', screens.name, folder, 'actual')

  const attempt = () => {
    rmSync(join(sandbox, 'runner'), { recursive: true })
    mkdirSync(join(sandbox, 'runner'))

    return accept('gameplay').find((line) => line.includes('battle-camera'))
  }

  const republish = () => {
    artifacts.pop()
    rmSync(join(api, 'zip', `${screens.id}.zip`))
    publish(screens.name, {})
  }

  write(join(content, 'baseline-sha.txt'), 'other\n')
  republish()

  expect(attempt()).toContain('come from another revision')

  rmSync(join(content, expectedImages('battle-camera')[0]))
  republish()

  expect(attempt()).toContain('screenshots are incomplete')

  artifacts.at(-1).digest = `sha256:${'0'.repeat(64)}`

  expect(attempt()).toContain('does not match its digest')
  expect(accepted()).toEqual([])
  expect(existsSync(join(sandbox, 'runner', folder))).toBe(false)
}, 60_000)

it('accepts the journeys and the packaged game by name', () => {
  publishResults()

  expect(accept('quality').join('\n')).toContain('Runs again, journey-map-rail')
  expect(accepted()).toEqual(['journey-wog-setup'])

  rmSync(join(sandbox, 'runner'), { recursive: true })
  mkdirSync(join(sandbox, 'runner'))
  accept('packaged-game', { environment: { GOONK_VISUAL_SKIP: '1' } })

  expect(accepted()).toEqual([
    'classic-gameplay',
    'engine-journeys',
    'packaged-game',
  ])
  expect(
    readFileSync(
      join(sandbox, 'runner/qualified/accepted/packaged-game'),
      'utf8',
    ),
  ).toBe(`${pin.run} ${fingerprint}\n`)
})

it('runs every check again after a failed run or a changed source', () => {
  publishResults()

  const run = { ...qualificationRun(pin), conclusion: 'failure' }

  expect(accept('quality', { run })).toEqual([
    'Runs again, every check: unexpected conclusion of the qualification: failure',
  ])

  write(join(root, 'web/mobile.mjs'), 'changed\n')
  commit('Changed source')

  expect(accept('quality')).toEqual([
    'Runs again, every check: web/mobile.mjs changed since the qualification',
  ])
  expect(
    accept('quality', { environment: { GITHUB_ACTIONS: 'false' } }),
  ).toEqual([])
  expect(accepted()).toEqual([])
})

it('skips an accepted check only for the same packaged game', () => {
  const runner = join(sandbox, 'runner')

  const check = (name) =>
    spawnSync(
      'bash',
      ['tests/quality/qualified.sh', name, 'sh', '-c', 'echo played; exit 3'],
      {
        cwd: workspace,
        encoding: 'utf8',
        env: { ...inherited, RUNNER_TEMP: runner },
      },
    )

  expect(check('packaged-game')).toMatchObject({
    status: 3,
    stdout: 'played\n',
  })

  write(join(runner, 'qualified/accepted/journey-map-rail'), '12 none\n')
  write(join(runner, 'qualified/accepted/packaged-game'), `12 ${fingerprint}\n`)

  expect(check('journey-map-rail')).toMatchObject({
    status: 0,
    stdout: 'Check journey-map-rail reused from qualification run 12\n',
  })
  expect(check('packaged-game').status).toBe(3)

  write(join(runner, 'packaged-fingerprint.txt'), `${'0'.repeat(64)}\n`)

  expect(check('packaged-game').status).toBe(3)

  write(join(runner, 'packaged-fingerprint.txt'), `${fingerprint}\n`)

  expect(check('packaged-game').status).toBe(0)
})
