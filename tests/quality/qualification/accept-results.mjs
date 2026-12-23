import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { expectedImages, pagesComparisons } from '../visual/matrix-plan.mjs'
import {
  changeRefusals,
  comparisonRefusals,
  engineRefusals,
  findArtifact,
  journeyRefusals,
  packagedRefusals,
  readEvidencePin,
  runRefusals,
  suiteRefusals,
} from './reuse-rules.mjs'

const publicationPath = '.github/workflows/pages.yml'

function commands(root, environment) {
  const text = (command, ...args) =>
    execFileSync(command, args, {
      cwd: root,
      env: environment,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    })
  const base = `repos/${environment.GITHUB_REPOSITORY}/actions`
  const list = (path, field) =>
    JSON.parse(
      text('gh', 'api', '--paginate', '--slurp', `${base}/${path}`),
    ).flatMap((page) => page[field])
  return {
    git: (...args) => text('git', ...args),
    names: (script, ...args) =>
      text('bash', `tests/quality/${script}`, '--list', ...args)
        .trim()
        .split('\n'),
    run: (number) => JSON.parse(text('gh', 'api', `${base}/runs/${number}`)),
    jobs: (number) => list(`runs/${number}/jobs?per_page=100`, 'jobs'),
    artifacts: (number) =>
      list(`runs/${number}/artifacts?per_page=100`, 'artifacts'),
    download({ id: number, digest }, folder) {
      mkdirSync(folder, { recursive: true })
      const archive = `${folder}.zip`
      const target = openSync(archive, 'w')
      try {
        execFileSync('gh', ['api', `${base}/artifacts/${number}/zip`], {
          env: environment,
          stdio: ['ignore', target, 'inherit'],
        })
      } finally {
        closeSync(target)
      }
      const received = createHash('sha256')
        .update(readFileSync(archive))
        .digest('hex')
      if (received !== digest)
        throw new Error(`Artifact ${number} does not match its digest`)
      text('unzip', '-q', archive, '-d', folder)
      rmSync(archive)
    },
  }
}

function requireNone(refusals) {
  if (refusals.length) throw new Error(refusals.join('; '))
}

function authenticate(tools, workflow, environment) {
  const pin = readEvidencePin(workflow)
  requireNone(
    runRefusals({
      run: tools.run(pin.run),
      jobs: tools.jobs(pin.run),
      pin,
      repository: environment.GITHUB_REPOSITORY,
    }),
  )
  tools.git('fetch', '--no-tags', '--depth=1', 'origin', pin.sha)
  const paths = tools
    .git('diff', '--name-only', '--no-renames', '-z', pin.sha, 'HEAD')
    .split('\0')
    .filter(Boolean)
  const qualified = tools.git('show', `${pin.sha}:${publicationPath}`)
  requireNone(changeRefusals(paths, { qualified, published: workflow }))
  return pin
}

function readRecords(folder) {
  return readdirSync(folder).map((file) =>
    JSON.parse(readFileSync(join(folder, file), 'utf8')),
  )
}

function restoreScreens(suite, folder, session) {
  const { artifacts, pin, records, temporary, tools, work } = session
  const assembled = join(work, 'assembled', folder, 'actual')
  mkdirSync(assembled, { recursive: true })
  const parts = records.filter((record) => record.suite === suite)
  for (const { job } of parts) {
    const name = `qualified-screens-${job}`
    const source = join(work, name)
    if (!session.downloaded.has(name)) {
      tools.download(findArtifact(artifacts, name, pin), source)
      session.downloaded.add(name)
    }
    const screens = join(source, folder, 'actual')
    for (const file of readdirSync(screens))
      renameSync(join(screens, file), join(assembled, file))
  }
  const images = readdirSync(assembled).filter((file) => file.endsWith('.png'))
  const expected = expectedImages(suite)
  if (images.sort().join() !== expected.sort().join())
    throw new Error(`${suite}: the qualified screenshots are incomplete`)
  const commit = readFileSync(join(assembled, 'baseline-sha.txt'), 'utf8')
  if (commit.trim() !== pin.sha)
    throw new Error(`${suite}: the screenshots come from another revision`)
  const destination = join(temporary, folder, 'actual')
  mkdirSync(dirname(destination), { recursive: true })
  renameSync(assembled, destination)
}

function acceptScreens(session) {
  const { context, environment, records, workflow } = session
  if (environment.GOONK_VISUAL_SKIP === '1') return
  const artifact = `visual-baseline-${environment.GOONK_SUITE}`
  const suites = [...pagesComparisons(workflow)].filter(
    ([, comparison]) => comparison.artifact === artifact,
  )
  if (environment.GOONK_SUITE === 'hosted') suites.push(['hosted-library', {}])
  if (!suites.length) return
  session.attempt('every comparison', () => {
    requireNone(comparisonRefusals(records, context))
    for (const [suite, { folder }] of suites)
      session.attempt(`screens-${suite}`, () => {
        requireNone(suiteRefusals(suite, records, context.declared))
        if (folder) restoreScreens(suite, folder, session)
        session.accept(`screens-${suite}`)
      })
  })
}

function acceptChecks({
  accept,
  attempt,
  checks,
  context,
  environment,
  tools,
}) {
  if (environment.GOONK_SUITE === 'quality')
    for (const name of tools.names('quality-journeys.sh')) {
      const journey = `journey-${name}`
      attempt(journey, () => {
        requireNone(journeyRefusals(journey, checks, context))
        accept(journey)
      })
    }
  if (environment.GOONK_SUITE !== 'packaged-game') return
  attempt('engine journeys', () => {
    const expected = tools.names('engine-journeys.sh')
    requireNone(engineRefusals(checks, expected, context))
    accept(
      'engine-journeys',
      checks.filter(({ name }) => name.startsWith('engine-')),
    )
  })
  attempt('packaged game', () => {
    const parts = ['1', '2', '3', 'classic']
    const expected = tools.names('packaged-checks.sh', ...parts)
    requireNone(packagedRefusals(checks, expected, context))
    accept('packaged-game', checks)
    accept('classic-gameplay', checks)
  })
}

export function acceptQualifiedResults(root, environment, log) {
  if (environment.GITHUB_ACTIONS !== 'true') return
  const attempt = (name, action) => {
    try {
      action()
    } catch (error) {
      log(`Runs again, ${name}: ${error.message}`)
    }
  }
  attempt('every check', () => {
    const workflow = readFileSync(join(root, publicationPath), 'utf8')
    const tools = commands(root, environment)
    const pin = authenticate(tools, workflow, environment)
    const temporary = environment.RUNNER_TEMP
    const work = join(temporary, 'qualified')
    const results = join(work, 'results')
    const artifacts = tools.artifacts(pin.run)
    tools.download(findArtifact(artifacts, 'qualified-results', pin), results)
    mkdirSync(join(work, 'accepted'))
    const accept = (name, checks = []) => {
      const fingerprint =
        checks.find((record) => record.fingerprint)?.fingerprint ?? 'none'
      writeFileSync(join(work, 'accepted', name), `${pin.run} ${fingerprint}\n`)
      log(`Accepted from qualification run ${pin.run}: ${name}`)
    }
    const context = {
      sha: pin.sha,
      reference: environment.GOONK_VISUAL_REFERENCE_SHA,
      declared: (environment.GOONK_VISUAL_CHANGES ?? '')
        .split(' ')
        .filter(Boolean),
    }
    const session = {
      accept,
      artifacts,
      attempt,
      checks: readRecords(join(results, 'checked')),
      context,
      downloaded: new Set(),
      environment,
      pin,
      records: readRecords(join(results, 'compared')),
      temporary,
      tools,
      work,
      workflow,
    }
    acceptChecks(session)
    acceptScreens(session)
  })
}
