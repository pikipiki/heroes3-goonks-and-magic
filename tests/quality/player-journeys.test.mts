import { requireFixture } from './node-fixture.mts'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import {
  activeTestTitles,
  calledControls,
  matrixProblems,
  openGaps,
  repositoryContext,
  workflowJob,
} from './player-journeys-fixtures.mts'

import type { JourneyProof } from './player-journeys-fixtures.mts'
import type { NodeFixtureJson } from './node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const context = repositoryContext(
  fileURLToPath(new URL('../..', import.meta.url)),
)
const matrix = requireFixture(
  JSON.parse(context.read('docs/typescript-migration/player-journeys.json')),
  'playerJourneys',
)
const suitePath = 'tests/quality/quality-journeys.sh'
const mapRail = 'work/browser-tests/map-rail-fit-e2e.mts'

function altered(change: (copy: typeof matrix) => void): string[] {
  const copy = structuredClone(matrix)

  change(copy)

  return matrixProblems(copy, context)
}

function alteredFile(
  path: string,
  change: (source: string) => string,
): string[] {
  const read = (name: string) =>
    name === path ? change(context.read(name)) : context.read(name)

  return matrixProblems(matrix, { ...context, read })
}

it('proves every player function with controls that the CI calls', () => {
  expect(matrixProblems(matrix, context)).toEqual([])
})

it('never opens more gaps than the reviewed ones', () => {
  expect(openGaps(matrix)).toEqual([])
})

it('refuses a missing file, an unknown test and a journey outside the CI', () => {
  const [{ success }] = matrix.journeys

  const replace = (proof: Partial<JourneyProof>) =>
    altered(({ journeys: [journey] }) => {
      journey.success = { proof: [{ ...success.proof[0], ...proof }] }
    }).join('\n')

  const missing = 'work/browser-tests/absent-e2e.mjs'
  const orphan = 'work/browser-tests/shipyard-native-e2e.mjs'
  const test = 'tests/quality/marketplace.dom.test.mts'

  expect(replace({ file: missing })).toContain(`${missing} does not exist`)
  expect(replace({ file: orphan })).toContain(
    `${orphan} is not called by qualify-lot.yml/packaged`,
  )
  expect(replace({ job: 'elsewhere' })).toContain('unknown job elsewhere')
  expect(replace({ job: 'vitest', file: test, test: 'absent' })).toContain(
    `${test} has no active test named "absent"`,
  )
})

it('refuses a hidden, an undeclared and an already closed gap', () => {
  const [{ name }] = matrix.journeys
  const undeclared = altered(({ journeys: [journey] }) => {
    journey.engine = { missing: 'Aucun contrôle ne joue cette fonction.' }
  })

  expect(undeclared).toEqual([`${name} / engine: this gap is not declared`])

  const silent = altered(({ journeys: [journey] }) => delete journey.failure)

  expect(silent.join('\n')).toContain('needs one proof, reason or gap')

  const vague = altered(({ journeys: [journey] }) => {
    journey.failure = { notApplicable: 'non' }
  })

  expect(vague.join('\n')).toContain('needs an explained reason')

  const closed = altered((copy) => copy.acceptedGaps.push('Fini / success'))

  expect(closed).toEqual(['Fini / success: this declared gap is closed'])
})

it('refuses a game module that no player function claims', () => {
  const modules = [...context.modules, 'web/new-screen.mjs']

  expect(matrixProblems(matrix, { ...context, modules })).toEqual([
    'web/new-screen.mjs belongs to no player function',
  ])
})

it('notices a journey removed from the scripts or a removed CI step', () => {
  const unlisted = alteredFile(suitePath, (text) =>
    text.replace(' map-rail ', ' '),
  )

  expect(unlisted.join('\n')).toContain(
    `${mapRail} is not called by qualify-lot.yml/journeys`,
  )

  const commented = alteredFile(suitePath, (text) =>
    text.replace('  map-rail)', '#  map-rail)'),
  )

  expect(commented.join('\n')).toContain(`${mapRail} is not called by`)

  const removed = alteredFile('.github/workflows/qualify-lot.yml', (text) =>
    text.replace(
      '      - run: bash tests/quality/qualification-suites.sh\n',
      '',
    ),
  )

  expect(removed.join('\n')).toContain(
    'is not called by qualify-lot.yml/suites',
  )
})

it('follows package scripts and Vitest filters to the called files', () => {
  const lifecycle = calledControls(
    workflowJob(
      context.read('.github/workflows/g3-lifecycle.yml'),
      'lifecycle',
    ),
    context,
  )

  expect(lifecycle('work/browser-tests/modal-boundary-e2e.mjs')).toBe(true)
  expect(lifecycle('tests/quality/ui-panel-mount.dom.test.mjs')).toBe(true)
  expect(lifecycle('tests/quality/marketplace.dom.test.mts')).toBe(false)
  expect(lifecycle('tests/autosave.test.mjs')).toBe(false)
})

it('distinguishes the root Node discovery globs for JavaScript and TypeScript', () => {
  const typed = calledControls("node --test 'tests/*.test.{mjs,mts}'", context)
  const legacy = calledControls('node --test tests/*.test.mjs', context)

  expect(typed('tests/autosave.test.mjs')).toBe(true)
  expect(typed('tests/autosave.test.mts')).toBe(true)
  expect(legacy('tests/autosave.test.mjs')).toBe(true)
  expect(legacy('tests/autosave.test.mts')).toBe(false)
  expect(typed('tests/quality/autosave-runtime.test.mts')).toBe(false)
})

it('recognizes migrated browser journeys through the retry runner', () => {
  const file = 'work/browser-tests/map-rail-fit-e2e.mts'
  const wrapper = calledControls(
    'node work/browser-tests/retry-browser-crash.mts work/browser-tests/map-rail-fit-e2e.mjs',
    context,
  )
  const legacy = calledControls(
    'node work/browser-tests/map-rail-fit-e2e.mjs',
    context,
  )
  const typed = calledControls(`node ${file}`, context)

  expect(wrapper(file)).toBe(true)
  expect(legacy(file)).toBe(false)
  expect(typed(file)).toBe(true)
})

it('finds a real engine journey only in the lists of the engine job', () => {
  const file = 'work/browser-tests/new-game-in-session-e2e.mjs'
  const workflow = context.read('.github/workflows/qualify-lot.yml')

  const calls = (job: string, change: Partial<typeof context> = {}) =>
    calledControls(workflowJob(workflow, job), { ...context, ...change })(file)

  expect(calls('engine')).toBe(true)
  expect(calls('packaged')).toBe(false)
  expect(calls('engine', { engineLists: () => '' })).toBe(false)
})

it('reads only the tests that really run', () => {
  const source = `
    it('plain', run)
    it.each([1])('repeated', run)
    test.skip('skipped', run)
    test('optional', { skip: true }, run)
    describe.skip('group', () => { it('nested', run) })
    describe('open', () => { it(\`inner\`, run) })
  `

  expect([...activeTestTitles(source)]).toEqual(['plain', 'repeated', 'inner'])
})
