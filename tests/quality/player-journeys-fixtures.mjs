import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from '@typescript-eslint/parser'
import { browserScript } from '../../work/browser-tests/retry-browser-crash.mts'

import {
  engineEntries,
  resolveEngineList,
} from './engine-journey-resolution.mts'

export const states = ['success', 'failure', 'cancellation', 'resume', 'engine']
const suitePath = 'tests/quality/quality-journeys.sh'
const enginePath = 'tests/quality/engine-journeys.sh'
const lifecyclePath = /work\/browser-tests\/lifecycle-suite\.m[jt]s/u
const inactive = new Set(['skip', 'todo', 'fails', 'skipIf', 'runIf'])
const gameModulePath = /^(?:generated\/)?(web\/[^/]+\.mjs)$/u

const uncommented = (text) => text.replaceAll(/^\s*#.*$/gmu, '')

function keepListedJourneys(text) {
  const listed = /^journeys=\(([^)]*)\)$/mu.exec(text)?.[1].split(' ') ?? []
  return text.replaceAll(/^ {2}([\w-]+)\) .*;;$/gmu, (branch, name) =>
    name === 'all' || listed.includes(name) ? branch : '',
  )
}

function packageScript(read, folder, name) {
  if (folder.startsWith('..')) return ''
  const { scripts = {} } = JSON.parse(read(join(folder, 'package.json')))
  return [scripts[`pre${name}`], scripts[name]].filter(Boolean).join('\n')
}

function vitestFilters(text) {
  return [...text.matchAll(/vitest run([^\n&]*)/gu)]
    .map(([, options]) => options.trim().split(/\s+/u).filter(Boolean))
    .filter((options) => !options.includes('--config'))
    .map((options) => options.filter((option) => !option.startsWith('-')))
}

function followedTexts(text, { read, engineLists }) {
  const scripts = [
    ...text.matchAll(/(?:tests\/quality|work\/browser-tests)\/[\w-]+\.sh/gu),
  ].map(([path]) => {
    if (path === enginePath) return engineEntries(path, read, engineLists())
    const source = uncommented(read(path))
    return path === suitePath ? keepListedJourneys(source) : source
  })
  const packages = [
    ...text.matchAll(/pnpm (?:--dir (\S+) )?(?:run )?([\w:-]+)/gu),
  ].map(([, folder = '.', name]) => packageScript(read, folder, name))
  const lifecycleEntry = lifecyclePath.exec(text)?.[0]
  const lifecycle = lifecycleEntry
    ? [...read(lifecycleEntry).matchAll(/^\s*\[?'([\w-]+)'[,\]]/gmu)].map(
        ([, name]) => `${name}-e2e`,
      )
    : []
  return [...scripts, ...packages, ...lifecycle].filter(Boolean)
}

export function workflowJob(workflow, name) {
  const jobs = uncommented(workflow).split(/^jobs:$/mu)[1] ?? ''
  return (
    jobs
      .split(/^(?= {2}[\w-]+:$)/mu)
      .find((block) => block.startsWith(`  ${name}:\n`)) ?? ''
  )
}

export function journeyExists(root, script) {
  const entry = browserScript(join(root, 'work/browser-tests', `${script}.mjs`))

  return existsSync(entry)
}

export function calledControls(command, context) {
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

      return journeys.has(name) && hasEntry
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

function calleeNames(node) {
  if (node.type === 'Identifier') return [node.name]
  if (node.type === 'MemberExpression')
    return [...calleeNames(node.object), node.property.name]
  if (node.type === 'CallExpression') return calleeNames(node.callee)
  if (node.type === 'TaggedTemplateExpression') return calleeNames(node.tag)
  return []
}

function literalText(node) {
  if (node?.type === 'Literal') return node.value
  if (node?.type === 'TemplateLiteral' && !node.expressions.length)
    return node.quasis[0].value.cooked
  return undefined
}

function skipsByOption(node) {
  return node.arguments.some(
    ({ type, properties }) =>
      type === 'ObjectExpression' &&
      properties.some(({ key }) => inactive.has(key?.name)),
  )
}

export function activeTestTitles(source, filePath = 'journey.test.ts') {
  const titles = new Set()
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit)
    if (!node || typeof node.type !== 'string') return undefined
    if (node.type === 'CallExpression') {
      const [root, ...modifiers] = calleeNames(node.callee)
      if (['describe', 'it', 'test'].includes(root)) {
        if (modifiers.some((name) => inactive.has(name)) || skipsByOption(node))
          return undefined
        const title = literalText(node.arguments[0])
        if (root !== 'describe' && title) titles.add(title)
      }
    }
    for (const [key, child] of Object.entries(node))
      if (key !== 'parent' && child && typeof child === 'object') visit(child)
    return undefined
  }
  visit(parse(source, { sourceType: 'module', filePath }).body)
  return titles
}

function gameModules(root) {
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

export function repositoryContext(root) {
  const texts = new Map()
  const titles = new Map()
  const read = (path) => {
    if (!texts.has(path))
      texts.set(path, readFileSync(join(root, path), 'utf8'))
    return texts.get(path)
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
      return titles.get(file)
    },
  }
}

function jobCallers(jobs, context) {
  return Object.fromEntries(
    Object.entries(jobs).map(([job, callers]) => [
      job,
      callers.map((caller) => {
        const [workflow, name] = caller.split('/')
        const block = workflowJob(
          context.read(`.github/workflows/${workflow}`),
          name,
        )
        return { caller, calls: calledControls(block, context) }
      }),
    ]),
  )
}

function proofProblems({ job, file, test }, callers, context) {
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

function stateProblems(state, callers, context) {
  const { proof, notApplicable, missing, candidates = [] } = state ?? {}
  const answers = [proof, notApplicable, missing].filter(Boolean)
  if (answers.length !== 1) return ['needs one proof, reason or gap']
  if (proof)
    return proof.length
      ? proof.flatMap((control) => proofProblems(control, callers, context))
      : ['has an empty proof']
  const problems = answers[0].length < 20 ? ['needs an explained reason'] : []
  return problems.concat(
    candidates
      .filter((file) => !context.exists(file))
      .map((file) => `${file} does not exist`),
  )
}

export function openGaps({ journeys }) {
  return journeys.flatMap((journey) =>
    states
      .filter((state) => journey[state]?.missing)
      .map((state) => `${journey.name} / ${state}`),
  )
}

function moduleProblems({ journeys, sharedModules }, { modules }) {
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

export function matrixProblems(matrix, context) {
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
