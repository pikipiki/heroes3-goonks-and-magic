import { resolve } from 'node:path'

import typescript from 'typescript'
import { expect, test } from 'vitest'
import {
  lintMechanicalCandidate,
  mechanicalLint,
} from './mechanical-candidate-lint.mts'
import { virtualProject } from './plan-mechanical-typescript.mts'

import type { CompilerOptions } from 'typescript'

const ROOT = resolve(import.meta.dirname, '../..')
const TARGET = 'tests/quality/mechanical-lint-probe.mts'
const SOURCE = 'tests/quality/mechanical-lint-probe.mjs'
const OPTIONS: CompilerOptions = {
  module: typescript.ModuleKind.NodeNext,
  target: typescript.ScriptTarget.ESNext,
  strict: true,
  skipLibCheck: true,
}

test('rejects unsafe library types in a virtual candidate that compiles', async () => {
  const clean = 'export const WEIGHT = 10\n'
  const unsafe = "export const COUNT = JSON.parse('{}').count\n"
  const filename = resolve(ROOT, TARGET)
  const cleanProject = virtualProject(new Map([[filename, clean]]), OPTIONS)
  const unsafeProject = virtualProject(new Map([[filename, unsafe]]), OPTIONS)
  const types = unsafeProject.getSemanticDiagnostics(
    unsafeProject.getSourceFile(filename),
  )

  expect(types).toEqual([])
  await expect(
    lintMechanicalCandidate(
      mechanicalLint(ROOT, cleanProject),
      SOURCE,
      TARGET,
      clean,
    ),
  ).resolves.toEqual([])
  await expect(
    lintMechanicalCandidate(
      mechanicalLint(ROOT, unsafeProject),
      SOURCE,
      TARGET,
      unsafe,
    ),
  ).resolves.toEqual(
    expect.arrayContaining([
      expect.stringContaining('@typescript-eslint/no-unsafe-member-access'),
    ]),
  )

  const rootTest = 'tests/mechanical-lint-probe.test.mts'
  const rootSource = 'tests/mechanical-lint-probe.test.mjs'
  const rootFilename = resolve(ROOT, rootTest)
  const rootProject = virtualProject(new Map([[rootFilename, unsafe]]), OPTIONS)
  const rootProblems = await lintMechanicalCandidate(
    mechanicalLint(ROOT, rootProject),
    rootSource,
    rootTest,
    unsafe,
  )

  expect(rootProblems).toEqual(
    expect.arrayContaining([
      expect.stringContaining('@typescript-eslint/no-unsafe-member-access'),
    ]),
  )
})

test('rejects unsafe parser results returned by a virtual TypeScript tool', async () => {
  const source = 'scripts/mechanical-lint-probe.mjs'
  const target = 'scripts/mechanical-lint-probe.mts'
  const filename = resolve(ROOT, target)
  const unsafe = [
    'export function readLabel(text: string): { label: string } {',
    '  return JSON.parse(text)',
    '}',
  ].join('\n')
  const project = virtualProject(new Map([[filename, unsafe]]), OPTIONS)

  const problems = await lintMechanicalCandidate(
    mechanicalLint(ROOT, project),
    source,
    target,
    unsafe,
  )

  expect(
    project.getSemanticDiagnostics(project.getSourceFile(filename)),
  ).toEqual([])
  expect(problems).toContainEqual(
    expect.stringContaining('@typescript-eslint/no-unsafe-return'),
  )
})

test('locates repository rule failures without changing historical allowances', async () => {
  const candidate = 'export const OPTIONS = {\n  choose: () => true,\n}\n'
  const filename = resolve(ROOT, TARGET)
  const project = virtualProject(new Map([[filename, candidate]]), OPTIONS)
  const lint = mechanicalLint(ROOT, project)
  const lintWithHistory = {
    ...lint,
    baseline: {
      ...lint.baseline,
      structure: { [SOURCE + ' goonk/namedFunctions']: 1 },
    },
  }
  const problems = await lintMechanicalCandidate(
    lint,
    SOURCE,
    TARGET,
    candidate,
  )
  const historical = await lintMechanicalCandidate(
    lintWithHistory,
    SOURCE,
    TARGET,
    candidate,
  )

  expect(problems).toContain(
    SOURCE + ' goonk/namedFunctions: 1 lint problems, 0 allowed',
  )
  expect(problems).toContainEqual(
    expect.stringContaining(TARGET + '(2,11): goonk/namedFunctions:'),
  )
  expect(historical).not.toContainEqual(
    expect.stringContaining('goonk/namedFunctions'),
  )
})
