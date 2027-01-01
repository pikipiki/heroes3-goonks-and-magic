import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { expect, test } from 'vitest'

import { prepareBrowserDrafts } from './deepseek-mechanical-hints.mts'
import {
  typedConsumers,
  withConsumerDiagnostics,
} from './deepseek-typescript-consumers.mts'
import {
  compilerOptions,
  compilerDiagnostics,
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

test('includes all caller errors once per dependency and leaves the original diagnostics intact', () => {
  const original = new Map([
    ['helper', ['existing']],
    ['caller', ['invalid argument', 'invalid result']],
  ])
  const consumers = new Map([
    ['caller', new Set(['helper', 'other'])],
    ['clean', new Set(['other'])],
  ])
  const results = withConsumerDiagnostics(original, consumers)

  expect(results.get('helper')).toEqual([
    'existing',
    'invalid argument',
    'invalid result',
  ])
  expect(results.get('other')).toEqual(['invalid argument', 'invalid result'])
  expect(original.get('helper')).toEqual(['existing'])
  expect(original.has('other')).toBe(false)
})

test('rejects a parameter draft that breaks a tracked caller outside the wave', () => {
  const root = mkdtempSync(join(tmpdir(), 'deepseek-external-caller-'))
  const helper = join(root, 'work/browser-tests/fixture.mts')
  const caller = join(root, 'tests/caller.mts')

  try {
    execFileSync('git', ['init', '-q'], { cwd: root })
    mkdirSync(dirname(helper), { recursive: true })
    trackedFile(
      root,
      'tests/caller.mts',
      "import {increment} from '../work/browser-tests/fixture.mjs'\nincrement('text')",
    )

    const consumers = typedConsumers(root, [helper])
    const files = new Map([
      [helper, 'export function increment(amount) {return amount+1}'],
    ])
    const options = { ...compilerOptions(), types: [] }
    const project = virtualProject(files, options, consumers.keys())
    const errors = compilerDiagnostics(project)
    const isolated = virtualProject(files, options)
    const control = prepareBrowserDrafts(
      files,
      options,
      isolated,
      compilerDiagnostics(isolated),
      root,
    )
    const drafts = prepareBrowserDrafts(files, options, project, errors, root)

    expect(consumers.get(caller)).toEqual(new Set([helper]))
    expect(errors.has(caller)).toBe(false)
    expect(errors.get(helper)).toHaveLength(1)
    expect(control.get(helper)?.source).toContain('amount: number')
    expect(drafts.has(helper)).toBe(false)
  } finally {
    rmSync(root, { force: true, recursive: true })
  }
})
