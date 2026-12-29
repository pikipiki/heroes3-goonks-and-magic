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
})
