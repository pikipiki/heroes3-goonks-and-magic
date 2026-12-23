import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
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

it('plays each packaged check once, in the publication and in the qualification', () => {
  const [, matrix] = /\n {8}part: \[(.+)\]\n/u.exec(qualification)
  const parts = matrix.split(', ').map((part) => part.slice(1, -1).split(' '))
  const everything = list('packaged-checks.sh', '1', '2', '3', 'classic')
  const qualified = parts.flatMap((part) => list('packaged-checks.sh', ...part))
  expect(everything).toHaveLength(26)
  expect(new Set(everything).size).toBe(26)
  expect(qualified.toSorted()).toEqual(everything.toSorted())
  expect(stepWith('packaged-checks.sh 1 2 3\n')).toHaveLength(1)
  expect(stepWith('packaged-checks.sh classic\n')).toHaveLength(1)
})

it('plays each journey of the publication during the qualification', () => {
  const journeys = list('quality-journeys.sh')
  expect(journeys.length).toBeGreaterThan(0)
  for (const journey of journeys) {
    const found = stepWith(`quality-journeys.sh ${journey}\n`)
    expect(found, journey).toHaveLength(1)
    expect(found[0]).toContain("matrix.suite == 'quality'")
  }
  expect(qualification).toContain('quality-journeys.sh all\n')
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
