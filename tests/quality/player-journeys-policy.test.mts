import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

import {
  activeTestTitles,
  calledControls,
  journeyExists,
  matrixProblems,
  repositoryContext,
  workflowJob,
} from './player-journeys-fixtures.mts'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const CONTEXT = repositoryContext(ROOT)
const HOSTED = 'work/browser-tests/hosted-match-native-e2e.mts'
const SUITE = 'tests/quality/quality-journeys.sh'

it('resolves the typed hosted journey and refuses an absent entry', () => {
  expect(journeyExists(ROOT, 'hosted-match-native-e2e')).toBe(true)
  expect(journeyExists(ROOT, 'absent-native-e2e')).toBe(false)
})

it('rejects missing jobs, unlisted journeys and unrelated paths', () => {
  function read(path: string): string {
    return path === SUITE
      ? '  hosted) hosted-match-native-e2e;;'
      : CONTEXT.read(path)
  }

  const called = calledControls(
    'node retry-browser-crash.mts && bash ' + SUITE,
    { ...CONTEXT, read },
  )

  expect(workflowJob('', 'engine')).toBe('')
  expect(workflowJob('jobs:\n  other:\n', 'engine')).toBe('')
  expect(called(HOSTED)).toBe(false)
  expect(called('src/game.mts')).toBe(false)
})

it('recognizes table titles declared through a tagged template', () => {
  const titles = activeTestTitles("it.each`column`('tabulated', run)")

  expect([...titles]).toEqual(['tabulated'])
})

it('reports duplicate journeys, empty proofs, absent candidates and unknown modules', () => {
  const coverage = { notApplicable: 'This example has no interactive state.' }
  const name = 'Hosted game'
  const absent = 'work/browser-tests/absent-native-e2e.mjs'
  const journey = {
    name,
    area: 'online',
    code: ['web/absent.mjs'],
    success: { proof: [] },
    failure: { ...coverage, candidates: [absent] },
    cancellation: coverage,
    resume: coverage,
    engine: { proof: [{ job: 'engine', file: HOSTED, test: 'invalid title' }] },
  }
  const matrix = {
    jobs: { engine: ['qualify-lot.yml/engine'] },
    sharedModules: {},
    acceptedGaps: [],
    journeys: [journey, journey],
  }

  const problems = matrixProblems(matrix, { ...CONTEXT, modules: [] })

  expect(problems).toContain(name + ' is listed twice')
  expect(problems).toContain(name + ' / success: has an empty proof')
  expect(problems).toContain(name + ' / failure: ' + absent + ' does not exist')
  expect(problems).toContain(
    name + ' / engine: ' + HOSTED + ' is a journey without test titles',
  )
  expect(problems).toContain('web/absent.mjs is not a game module')
})
