import { resolve } from 'node:path'

import typescript from 'typescript'
import { expect, test } from 'vitest'
import { inheritedStructureRules } from './code-structure.mts'
import {
  lintMechanicalCandidate,
  mechanicalLint,
} from './mechanical-candidate-lint.mts'
import { inheritedStyleBaseline } from './migration-style.mts'
import { inheritedReadabilityRules } from './readability.mts'
import { inheritedWritingRules } from './writing-rules.mjs'
import {
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

import type { CompilerOptions } from 'typescript'

const ROOT = resolve(import.meta.dirname, '../..')
const TARGET = 'tests/quality/mechanical-lint-probe.mts'
const SOURCE = 'tests/quality/mechanical-lint-probe.mjs'
const OPTIONS: CompilerOptions = {
  module: typescript.ModuleKind.NodeNext,
  target: typescript.ScriptTarget.ESNext,
  strict: true,
  skipLibCheck: true,
  types: [],
}

test('rejects unsafe library types in a virtual candidate that compiles', async () => {
  const clean = 'export const WEIGHT = 10\n'
  const unsafe = "export const COUNT = JSON.parse('{}').count\n"
  const cleanTarget = 'tests/quality/mechanical-lint-clean-probe.mts'
  const cleanSource = 'tests/quality/mechanical-lint-clean-probe.mjs'
  const rootTest = 'tests/mechanical-lint-probe.test.mts'
  const rootSource = 'tests/mechanical-lint-probe.test.mjs'
  const filename = resolve(ROOT, TARGET)
  const project = virtualProject(
    new Map([
      [resolve(ROOT, cleanTarget), clean],
      [filename, unsafe],
      [resolve(ROOT, rootTest), unsafe],
    ]),
    OPTIONS,
  )
  const lint = mechanicalLint(ROOT, project)
  const types = project.getSemanticDiagnostics(project.getSourceFile(filename))

  expect(types).toEqual([])
  await expect(
    lintMechanicalCandidate(lint, cleanSource, cleanTarget, clean),
  ).resolves.toEqual([])
  await expect(
    lintMechanicalCandidate(lint, SOURCE, TARGET, unsafe),
  ).resolves.toEqual(
    expect.arrayContaining([
      expect.stringContaining('@typescript-eslint/no-unsafe-member-access'),
    ]),
  )

  const rootProblems = await lintMechanicalCandidate(
    lint,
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

  const migrated = await lintMechanicalCandidate(
    lint,
    SOURCE,
    TARGET,
    candidate,
    candidate,
  )

  expect(migrated).toEqual([])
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

test('caps inherited style by rule and maintains the TypeScript requirements', () => {
  const prior = {
    [SOURCE + ' id-length']: 2,
    [SOURCE + ' goonk/blankLines']: 1,
  }
  const virtual = [
    'id-length',
    'goonk/namedFunctions',
    'goonk/namedFunctions',
    'goonk/groupedTypeImports',
    '@typescript-eslint/explicit-function-return-type',
    null,
  ]

  expect(inheritedStyleBaseline(prior, SOURCE, virtual)).toEqual({
    ...prior,
    [SOURCE + ' goonk/namedFunctions']: 2,
  })
})

test('measures inherited style only inside each rule family’s scope', () => {
  const script = 'work/browser-tests/probe.mts'
  const shortName = 'const app = 1'
  const braces = 'if (open) close()'
  const predicates = 'units.filter(Boolean)'

  expect(inheritedStructureRules(shortName, TARGET)).toContain('id-length')
  expect(inheritedStructureRules(shortName, script)).toEqual([])
  expect(inheritedReadabilityRules(predicates, script)).toContain(
    'goonk/explicitPredicates',
  )
  expect(inheritedReadabilityRules(predicates, 'examples/probe.mts')).toEqual(
    [],
  )
  expect(inheritedWritingRules(braces, TARGET)).toContain('curly')
  expect(inheritedWritingRules(braces, script)).toEqual([])
  expect(
    inheritedWritingRules(braces, TARGET.replace('.mts', '.test.mts')),
  ).toEqual([])
})

test('keeps the filesystem overloads on bound stat readers', () => {
  const filename = resolve(ROOT, TARGET)
  const source = [
    "import fs from 'node:fs'",
    'const readLink = fs.lstatSync.bind(fs)',
    'const readFile = fs.statSync.bind(fs)',
    "const size: number = readLink('.').size",
    "const large: bigint = readFile('.', { bigint: true }).size",
    "const unsafeSize: number = readLink('.', { bigint: true }).size",
    "const missing: fs.Stats = readFile('.', { throwIfNoEntry: false })",
  ].join('\n')
  const project = virtualProject(
    new Map([[filename, source]]),
    compilerOptions(),
  )
  const file = project.getSourceFile(filename)

  if (!file) {
    throw new Error('Missing filesystem probe')
  }

  const problems = project.getSemanticDiagnostics(file)
  const locations = problems.map(({ code, start }) => {
    if (start === undefined) {
      throw new Error('Missing filesystem diagnostic position')
    }

    return [code, file.getLineAndCharacterOfPosition(start).line]
  })

  expect(locations).toEqual([
    [2322, 5],
    [2322, 6],
  ])
})
