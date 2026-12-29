import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { expect, test } from 'vitest'

import { typedConsumers } from './deepseek-typescript-consumers.mts'
import {
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

function trackedFile(root: string, filename: string, text: string): void {
  const fullName = join(root, filename)

  mkdirSync(dirname(fullName), { recursive: true })
  writeFileSync(fullName, text)
  execFileSync('git', ['add', '--', filename], { cwd: root })
}

test('type-checks a helper against its existing TypeScript caller', () => {
  const root = mkdtempSync(join(tmpdir(), 'deepseek-typed-caller-'))
  const caller = join(root, 'tests/caller.mts')
  const target = join(root, 'tests/fixture.mts')

  try {
    execFileSync('git', ['init', '-q'], { cwd: root })
    trackedFile(
      root,
      'tests/caller.mts',
      "import { getName } from './fixture.mjs'\nconst name: string = getName()",
    )
    trackedFile(
      root,
      'tests/unrelated.mts',
      "import 'fixture.mjs'\nimport './old-fixture.mjs'\nexport const message = './fixture.mjs'",
    )
    trackedFile(
      root,
      'docs/archive.mts',
      "export { getName } from '../tests/fixture.mjs'",
    )
    trackedFile(root, 'tests/other.mts', 'export const value = 2')

    const consumers = typedConsumers(root, [target])
    const offers = new Map([[target, 'export const getName = (): number => 7']])
    const project = virtualProject(offers, compilerOptions(), consumers.keys())
    const errors = project.getSemanticDiagnostics(project.getSourceFile(caller))

    expect(typedConsumers(root, [])).toEqual(new Map())
    expect(consumers).toEqual(new Map([[caller, new Set([target])]]))
    expect(errors.map(({ code }) => code)).toContain(2322)
  } finally {
    rmSync(root, { force: true, recursive: true })
  }
})
