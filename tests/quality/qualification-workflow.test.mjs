import { execFileSync } from 'node:child_process'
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
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { workflowJob } from './player-journeys-fixtures.mjs'
import { pagesComparisons } from './visual/matrix-plan.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))

const read = (path) => readFileSync(`${root}/${path}`, 'utf8')

const pages = read('.github/workflows/pages.yml')
const qualification = read('.github/workflows/qualify-lot.yml')

const list = (script, ...args) =>
  execFileSync('bash', [`tests/quality/${script}`, '--list', ...args], {
    cwd: root,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')

const steps = pages.split(/^ {6}- /mu)

const stepWith = (text) => steps.filter((step) => step.includes(text))

it('holds long qualification jobs until suites passes', () => {
  for (const job of ['coverage-plan', 'browser-plan']) {
    expect(workflowJob(qualification, job)).toMatch(/^ {4}needs: suites$/mu)
  }

  for (const job of [
    'compare',
    'packaged',
    'engine',
    'journeys',
    'source127',
    'compared',
  ]) {
    const definition = workflowJob(qualification, job)

    expect(definition).toMatch(
      /^ {4}needs:\s*\[[^\n]+, suites, browser-plan(?:, visual-reference)?\]$/mu,
    )
    expect(definition).toContain(
      "!cancelled() && needs.suites.result == 'success'",
    )
  }
})

it('joins every Vitest shard before applying the coverage gate', () => {
  const plan = workflowJob(qualification, 'coverage-plan')
  const measure = workflowJob(qualification, 'measure')
  const assembled = workflowJob(qualification, 'measure-assembled')
  const reconcile = workflowJob(qualification, 'reconcile')

  expect(plan).toContain('shards=[1,2,3,4]')
  expect(plan).toContain('name: measure-previous')
  expect(measure).toContain('vitest run --shard=')
  expect(measure).toContain('--reporter=default --reporter=blob')
  expect(measure).toContain('qualify-coverage-files.mts')
  expect(measure).not.toContain('vitest list --filesOnly --shard')
  expect(assembled).toContain('vitest run --merge-reports=')
  expect(assembled).toContain('vitest list --filesOnly')
  expect(assembled).toContain('name: measure-${{ matrix.revision }}')
  expect(reconcile).toMatch(/needs: .*measure-assembled/u)
  expect(reconcile).toContain('name: measure-candidate')
  expect(reconcile).toContain('name: measure-previous')
  expect(reconcile).toContain('const key = join(root, source)')
  expect(reconcile).toContain('assert.equal(report[key]?.path, key')
  expect(reconcile).toContain('native[key] = report[key]')
})

it('runs each publication journey group once and keeps its artifacts', () => {
  const journeys = workflowJob(qualification, 'journeys')
  const groups = journeys.split(/^ {6}- /mu)

  const selected = [...journeys.matchAll(/^ {12}journeys: (.+)$/gmu)].flatMap(
    ([, names]) => names.split(' '),
  )

  expect(selected.toSorted()).toEqual(list('quality-journeys.sh').toSorted())
  expect(journeys).toContain('fail-fast: false')

  for (const command of [
    'quality-journeys.sh --select',
    'record-checks.sh journeys-',
    'name: checked-journeys-',
  ]) {
    const matches = groups.filter((step) => step.includes(command))

    expect(matches, command).toHaveLength(1)
    expect(matches[0]).toContain("startsWith(matrix.part, 'browser-')")
  }

  for (const command of [
    'run build-storybook',
    'run test:storybook',
    'compare-storybook-reference.sh',
    'name: storybook-review',
  ]) {
    const matches = groups.filter((step) => step.includes(command))

    expect(matches, command).toHaveLength(1)
    expect(matches[0]).toContain("matrix.part == 'storybook'")
  }

  expect(journeys).toContain('part: lifecycle-1')
  expect(journeys).toContain('part: lifecycle-2')
  expect(journeys).toContain('run test:lifecycle')
  expect(journeys).toContain('node work/browser-tests/lifecycle-suite.mjs')
})

it('limits checkout downloads and fetches the candidate archive for engine jobs', () => {
  for (const job of [
    'compare',
    'journeys',
    'packaged',
    'engine',
    'source127',
  ]) {
    const definition = workflowJob(qualification, job)

    expect(definition).toContain('!/outputs/')
    expect(definition).toContain('sparse-checkout-cone-mode: false')
  }

  for (const job of ['measure', 'suites', 'reconcile']) {
    const definition = workflowJob(qualification, job)

    expect(definition).toContain('!/outputs/**/*.gz')
    expect(definition).toContain('!/outputs/**/*.zip')
    expect(definition).toContain('!/outputs/**/*.png')
  }

  const suites = workflowJob(qualification, 'suites')

  expect(suites).toContain('/outputs/goonk-art/portraits-hd-*-v1.png')

  for (const job of ['suites', 'measure', 'packaged', 'engine', 'source127']) {
    expect(workflowJob(qualification, job)).toContain(
      'bash tests/quality/stage-package.sh --fetch-archive',
    )
  }
})

it('plays each packaged check once, in the publication and in the qualification', () => {
  const packed = workflowJob(qualification, 'packaged')
  const rows = [...packed.matchAll(/^ {12}checks: (.+)$/gmu)]
  const classic = [...packed.matchAll(/^ {12}cases: (.+)$/gmu)].flatMap(
    ([, names]) => names.split(','),
  )
  const everything = list('packaged-checks.sh', '1', '2', '3', 'classic')
  const qualified = rows.flatMap(([, names]) => names.split('|'))

  qualified.push('classic WoG and ERA gameplay')

  expect(classic.toSorted()).toEqual([
    'bounty-combat',
    'en',
    'espionage',
    'fr',
    'loot-artifacts',
    'team-ai',
    'warehouses',
    'wizardry-scroll',
  ])
  expect(everything).toHaveLength(27)
  expect(new Set(everything).size).toBe(27)
  expect(qualified.toSorted()).toEqual(everything.toSorted())
  expect(stepWith('packaged-checks.sh 1 2 3\n')).toHaveLength(1)
  expect(stepWith('packaged-checks.sh classic\n')).toHaveLength(1)
})

it('plays every listed journey with the real engine in both workflows', () => {
  const folder = 'tests/quality/engine-journeys'
  const lines = readdirSync(`${root}/${folder}`).flatMap((file) =>
    read(`${folder}/${file}`).trimEnd().split('\n'),
  )

  for (const line of lines) {
    expect(line).toMatch(/^[\w ,-]+\|[\w-]+-e2e\|(?:[A-Z_]+=\S+ ?)*$/u)

    const [, script] = line.split('|')

    expect(existsSync(`${root}/work/browser-tests/${script}.mjs`)).toBe(true)
  }

  const names = list('engine-journeys.sh')

  expect(names).toEqual(lines.map((line) => line.split('|')[0]))
  expect(new Set(names).size).toBe(names.length)

  const parts = execFileSync('bash', [`${folder}.sh`, '--parts'], {
    cwd: root,
    encoding: 'utf8',
  })

  expect(JSON.parse(parts).map((part) => `${part}.txt`)).toEqual(
    readdirSync(`${root}/${folder}`),
  )

  const job = workflowJob(qualification, 'engine')
  const hosted = workflowJob(qualification, 'hosted-engine')
  const builder = workflowJob(qualification, 'hosted-server')

  expect(hosted).toContain('fromJSON(needs.packages.outputs.hosted_parts)')
  expect(hosted).toContain('steps: *engine-steps')
  expect(builder).toContain('name: qualified-match-server')
  expect(job).toContain('name: qualified-match-server')
  expect(job).toContain('fromJSON(needs.packages.outputs.engine_parts)')
  expect(job).toContain('        timeout-minutes: 12\n')
  expect(job).toContain('engine-journeys.sh ${{ matrix.part }}\n')
  expect(workflowJob(qualification, 'compared')).toContain(' engine,')
  expect(stepWith('engine-journeys.sh all\n')).toHaveLength(1)
  expect(() =>
    execFileSync('bash', ['tests/quality/engine-journeys.sh', 'absent'], {
      cwd: root,
      stdio: 'ignore',
    }),
  ).toThrow('Command failed')
})

it('plays each journey of the publication during the qualification', () => {
  const journeys = list('quality-journeys.sh')

  expect(journeys.length).toBeGreaterThan(0)

  for (const journey of journeys) {
    const found = stepWith(`quality-journeys.sh ${journey}\n`)

    expect(found, journey).toHaveLength(1)
    expect(found[0]).toContain("matrix.suite == 'quality'")
  }

  expect(qualification).toContain('quality-journeys.sh --select')

  for (const command of ['test:storybook', 'test:lifecycle'])
    expect(qualification).toContain(`tests/quality run ${command}\n`)

  expect(qualification).toContain('compare-storybook-reference.sh\n')
})

it('names every reusable comparison after its own suite', () => {
  for (const suite of pagesComparisons(pages).keys()) {
    const [line] = pages
      .split('\n')
      .filter((text) => text.includes(`qualified.sh screens-${suite} `))

    expect(line, suite).toMatch(
      suite === 'gameplay'
        ? /compare-screen-matrix\.mjs "[^"]+" "[^"]+"$/u
        : new RegExp(`compare-screen-matrix\\.mjs .* ${suite}$`, 'u'),
    )
  }

  expect(pages).toContain(
    'qualified.sh screens-hosted-library bash tests/quality/compare-hosted-library.sh',
  )
})

it('always plays the checks that the publication cannot take over', () => {
  for (const command of [
    'tests/quality run check:types',
    'tests/quality run lint',
    'tests/quality run test\n',
    'verify-coverage.mjs',
    'quality-journeys.sh storage-bridges',
    'compare-storybook-reference.sh',
    'compare-army-upgrade-quotes.mjs',
    'compare-session-recovery.mjs',
    'pnpm run verify:web',
    'stage-package.sh',
  ])
    for (const step of [stepWith(command)].flat()) {
      expect(step).not.toContain('qualified.sh')
      expect(step).toContain('matrix.suite ==')
    }

  const [acceptance] = stepWith('accept-qualified-results.sh')

  expect(acceptance).toContain('continue-on-error: true')
  expect(steps.indexOf(acceptance)).toBeGreaterThan(
    steps.findIndex((step) => step.includes('GOONK_VISUAL_REFERENCE_SHA=')),
  )
})

it('keeps the rights and the secrets of both workflows', () => {
  expect(qualification).toContain(
    '\npermissions:\n  contents: read\n  actions: read\nconcurrency:',
  )
  expect(qualification).not.toMatch(/secrets\.|: write|self-hosted/u)
  expect(pages).not.toMatch(/secrets\.|self-hosted/u)
  expect(pages.match(/: write$/gmu)).toEqual([': write', ': write'])
})

it('assembles both public web trees for a comparator without changing the source checkout', () => {
  const fixture = mkdtempSync(join(tmpdir(), 'goonk-compare-projection-'))
  const candidate = join(fixture, 'candidate')
  const reference = join(fixture, 'reference')
  const comparator = 'tests/quality/compare-fixture.mjs'
  const wrapper = 'tests/quality/visual-reference.sh'
  const compiled = 'generated/web'
  const manual = 'web'
  const moduleName = 'screen.mjs'
  const styleName = 'screen.css'
  const comparatorSource = `import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
const candidate = resolve(import.meta.dirname, '../..')
const [reference] = process.argv.slice(2)
for (const project of [candidate, reference]) {
  for (const name of ['screen.mjs', 'screen.css']) {
    process.stdout.write(readFileSync(join(project, 'web', name), 'utf8'))
  }
}
`

  try {
    mkdirSync(join(candidate, 'tests/quality'), { recursive: true })
    copyFileSync(join(root, wrapper), join(candidate, wrapper))
    writeFileSync(join(candidate, comparator), comparatorSource)

    for (const [project, name] of [
      [candidate, 'candidate'],
      [reference, 'reference'],
    ]) {
      mkdirSync(join(project, compiled), { recursive: true })
      mkdirSync(join(project, manual), { recursive: true })
      writeFileSync(join(project, compiled, moduleName), name + ' module\n')
      writeFileSync(join(project, manual, styleName), name + ' style\n')
    }

    const output = execFileSync(
      'bash',
      [join(candidate, wrapper), '--compare', comparator, reference],
      { cwd: candidate, encoding: 'utf8' },
    )

    expect(output).toBe(
      'candidate module\ncandidate style\nreference module\nreference style\n',
    )
    expect(existsSync(join(candidate, manual, moduleName))).toBe(false)
    expect(existsSync(join(reference, manual, moduleName))).toBe(false)
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})
