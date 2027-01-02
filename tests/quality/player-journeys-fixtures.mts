import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { activeTestTitles } from './player-journey-titles.mts'
import { browserScript } from '../../work/browser-tests/retry-browser-crash.mts'

import {
  engineEntries,
  resolveEngineList,
} from './engine-journey-resolution.mts'

import { required } from '../../src/browser/required-value.mts'
import { z } from 'zod'
import type {
  JourneyState,
  Reader,
  JourneyMatrix,
  WorkflowSources,
  RepositoryContext,
  Control,
  JourneyProof,
  StateCoverage,
  JobCallers,
} from './player-journeys-fixtures.types.mts'
const PACKAGE_SCHEMA = z.object({
  scripts: z.record(z.string(), z.string()).optional(),
})
export { activeTestTitles }
export type {
  JourneyProof,
  JourneyMatrix,
} from './player-journeys-fixtures.types.mts'
export const states: readonly JourneyState[] = [
  'success',
  'failure',
  'cancellation',
  'resume',
  'engine',
]
const suitePath = 'tests/quality/quality-journeys.sh'
const enginePath = 'tests/quality/engine-journeys.sh'
const lifecyclePath = /work\/browser-tests\/lifecycle-suite\.m[jt]s/u

const gameModulePath = /^(?:generated\/)?(web\/[^/]+\.mjs)$/u

const uncommented = (text: string): string => text.replaceAll(/^\s*#.*$/gmu, '')

function keepListedJourneys(text: string): string {
  const listed = /^journeys=\(([^)]*)\)$/mu.exec(text)?.[1]?.split(' ') ?? []

  return text.replaceAll(
    /^ {2}([\w-]+)\) .*;;$/gmu,
    (branch: string, name: string): string =>
      name === 'all' || listed.includes(name) ? branch : '',
  )
}

function packageScript(read: Reader, folder: string, name: string): string {
  if (folder.startsWith('..')) return ''

  const { scripts = {} } = PACKAGE_SCHEMA.parse(
    JSON.parse(read(join(folder, 'package.json'))),
  )

  return [scripts[`pre${name}`], scripts[name]].filter(Boolean).join('\n')
}

function vitestFilters(text: string): string[][] {
  return [...text.matchAll(/vitest run([^\n&]*)/gu)]
    .map(([, options]) =>
      required(options, 'vitest options').trim().split(/\s+/u).filter(Boolean),
    )
    .filter((options) => !options.includes('--config'))
    .map((options) => options.filter((option) => !option.startsWith('-')))
}

function followedTexts(
  text: string,
  { read, engineLists }: WorkflowSources,
): string[] {
  const scripts = [
    ...text.matchAll(/(?:tests\/quality|work\/browser-tests)\/[\w-]+\.sh/gu),
  ].map(([path]) => {
    if (path === enginePath) return engineEntries(path, read, engineLists())

    const source = uncommented(read(path))

    return path === suitePath ? keepListedJourneys(source) : source
  })
  const packages = [
    ...text.matchAll(/pnpm (?:--dir (\S+) )?(?:run )?([\w:-]+)/gu),
  ].map(([, folder = '.', name]) =>
    packageScript(read, folder, required(name, 'script name')),
  )
  const lifecycleEntry = lifecyclePath.exec(text)?.[0]
  const lifecycle = lifecycleEntry
    ? [...read(lifecycleEntry).matchAll(/^\s*\[?'([\w-]+)'[,\]]/gmu)].map(
        ([, name]) => `${name}-e2e`,
      )
    : []

  return [...scripts, ...packages, ...lifecycle].filter(Boolean)
}

export function workflowJob(workflow: string, name: string): string {
  const jobs = uncommented(workflow).split(/^jobs:$/mu)[1] ?? ''

  return (
    jobs
      .split(/^(?= {2}[\w-]+:$)/mu)
      .find((block) => block.startsWith(`  ${name}:\n`)) ?? ''
  )
}

export function journeyExists(root: string, script: string): boolean {
  const entry = browserScript(join(root, 'work/browser-tests', `${script}.mjs`))

  return existsSync(entry)
}

export function calledControls(
  command: string,
  context: WorkflowSources,
): Control {
  const texts = [command]
  for (const text of texts)
    for (const next of followedTexts(text, context))
      if (!texts.includes(next)) texts.push(next)

  const complete = texts.join('\n')
  const journeys = new Set(
    [...complete.matchAll(/[\w-]+-e2e\b/gu)].map(([name]) => name),
  )
  const filters = vitestFilters(complete)
  const typedNodeSuite = complete.includes("--test 'tests/*.test.{mjs,mts}'")
  const legacyNodeSuite = complete.includes('--test tests/*.test.mjs')

  return (file) => {
    const journey = /^work\/browser-tests\/([\w-]+)\.(m[jt]s)$/u.exec(file)
    if (journey) {
      const [, name, extension] = journey
      const invokesTypeScript =
        complete.includes('retry-browser-crash.mts') || complete.includes(file)
      const hasEntry = extension === 'mjs' || invokesTypeScript

      return journeys.has(required(name, 'journey')) && hasEntry
    }

    const nodeExtension = /^tests\/[\w-]+\.test\.(m[jt]s)$/u.exec(file)?.[1]
    if (nodeExtension) {
      const legacyTest = legacyNodeSuite && nodeExtension === 'mjs'

      return typedNodeSuite || legacyTest
    }

    if (!/^tests\/quality\/[\w.-]+\.test\.m[jt]s$/u.test(file)) return false

    return filters.some(
      (names) => !names.length || names.some((name) => file.includes(name)),
    )
  }
}

function gameModules(root: string): string[] {
  const listing = execFileSync(
    'git',
    ['ls-files', '-z', '--', 'web', 'generated/web'],
    { cwd: root, encoding: 'utf8' },
  )
  const modules = []

  for (const path of listing.split('\0')) {
    const served = gameModulePath.exec(path)?.[1]

    if (served && existsSync(join(root, path))) {
      modules.push(served)
    }
  }

  return modules
}

export function repositoryContext(root: string): RepositoryContext {
  const texts = new Map<string, string>()
  const titles = new Map<string, ReadonlySet<unknown>>()

  const read = (path: string): string => {
    if (!texts.has(path))
      texts.set(path, readFileSync(join(root, path), 'utf8'))

    return required(texts.get(path), path)
  }

  const engineFolder = 'tests/quality/engine-journeys'

  return {
    read,
    engineLists: () =>
      resolveEngineList(
        root,
        readdirSync(join(root, engineFolder))
          .map((name) => read(`${engineFolder}/${name}`))
          .join('\n'),
      ),
    exists: (path) => existsSync(join(root, path)),
    modules: gameModules(root),
    titles(file) {
      if (!titles.has(file))
        titles.set(file, activeTestTitles(read(file), file))

      return required(titles.get(file), file)
    },
  }
}

function jobCallers(
  jobs: JourneyMatrix['jobs'],
  context: RepositoryContext,
): JobCallers {
  return Object.fromEntries(
    Object.entries(jobs).map(([job, callers]) => [
      job,
      callers.map((caller) => {
        const [workflow, name] = caller.split('/')
        const block = workflowJob(
          context.read(`.github/workflows/${workflow}`),
          required(name, 'job name'),
        )

        return { caller, calls: calledControls(block, context) }
      }),
    ]),
  )
}

function proofProblems(
  { job, file, test }: JourneyProof,
  callers: JobCallers,
  context: RepositoryContext,
): string[] {
  if (!context.exists(file)) return [`${file} does not exist`]

  if (!callers[job]?.length) return [`${file} names the unknown job ${job}`]

  const problems = callers[job]
    .filter(({ calls }) => !calls(file))
    .map(({ caller }) => `${file} is not called by ${caller}`)
  const journey = file.startsWith('work/browser-tests/')
  if (journey && test) problems.push(`${file} is a journey without test titles`)

  if (!journey && !context.titles(file).has(test))
    problems.push(`${file} has no active test named "${test}"`)

  return problems
}

function stateProblems(
  state: StateCoverage | undefined,
  callers: JobCallers,
  context: RepositoryContext,
): string[] {
  const { proof, notApplicable, missing, candidates = [] } = state ?? {}
  const answers = [proof, notApplicable, missing].filter(Boolean)
  if (answers.length !== 1) return ['needs one proof, reason or gap']

  if (proof)
    return proof.length
      ? proof.flatMap((control) => proofProblems(control, callers, context))
      : ['has an empty proof']

  const problems =
    required(answers[0], 'state reason').length < 20
      ? ['needs an explained reason']
      : []

  return problems.concat(
    candidates
      .filter((file) => !context.exists(file))
      .map((file) => `${file} does not exist`),
  )
}

export function openGaps({
  journeys,
}: Pick<JourneyMatrix, 'journeys'>): string[] {
  return journeys.flatMap((journey) =>
    states
      .filter((state) => journey[state]?.missing)
      .map((state) => `${journey.name} / ${state}`),
  )
}

function moduleProblems(
  { journeys, sharedModules }: JourneyMatrix,
  { modules }: RepositoryContext,
): string[] {
  const cited = new Set([
    ...journeys.flatMap(({ code }) => code),
    ...Object.keys(sharedModules),
  ])

  return [
    ...modules
      .filter((path) => !cited.has(path))
      .map((path) => `${path} belongs to no player function`),
    ...[...cited]
      .filter((path) => !modules.includes(path))
      .map((path) => `${path} is not a game module`),
  ]
}

export function matrixProblems(
  matrix: JourneyMatrix,
  context: RepositoryContext,
): string[] {
  const callers = jobCallers(matrix.jobs, context)
  const names = matrix.journeys.map(({ name }) => name)
  const gaps = openGaps(matrix)

  return [
    ...names
      .filter((name, index) => names.indexOf(name) !== index)
      .map((name) => `${name} is listed twice`),
    ...matrix.journeys.flatMap((journey) =>
      states.flatMap((state) =>
        stateProblems(journey[state], callers, context).map(
          (problem) => `${journey.name} / ${state}: ${problem}`,
        ),
      ),
    ),
    ...gaps
      .filter((gap) => !matrix.acceptedGaps.includes(gap))
      .map((gap) => `${gap}: this gap is not declared`),
    ...matrix.acceptedGaps
      .filter((gap) => !gaps.includes(gap))
      .map((gap) => `${gap}: this declared gap is closed`),
    ...moduleProblems(matrix, context),
  ]
}
