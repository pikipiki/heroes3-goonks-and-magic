import { nativeDraft } from './deepseek-native-state.mts'
import typescript from 'typescript'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import {
  prepareBrowserDrafts,
  prepareTestReads,
} from './deepseek-mechanical-hints.mts'
import {
  screeningGroups,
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

test('narrows only strict property reads in active test modules', async () => {
  const root = join(import.meta.dirname, '../..')
  const target = 'tests/quality/read-panel.dom.test.mts'
  const active = join(root, target)
  const direct = join(root, 'tests/read-state.test.mts')
  const assertion = join(root, 'tests/assertion.test.mts')
  const caught = join(root, 'tests/caught.test.mts')
  const assigned = join(root, 'tests/assigned.test.mts')
  const collision = join(root, 'tests/collision.test.mts')
  const atLimit = join(root, 'tests/limit.test.mts')
  const historical = join(root, 'tests/fixtures/archive.test.mts')
  const prefix =
    "import assert from 'node:assert/strict'\nconst entries = [{ name: 'hero' }]\n"
  const source = prefix + 'export const name = entries[0].name'
  const full = source + "\nentries.push({ name: 'unit' })".repeat(297)
  const files = new Map([
    [atLimit, full],
    [active, source],
    [direct, prefix + 'export const name = entries.at(0).name'],
    [assertion, prefix + "assert.equal(entries[0].name, 'hero')"],
    [caught, prefix + 'try { entries[1].name } catch {}'],
    [assigned, prefix + "entries[0].name = 'army'"],
    [collision, source + '\nconst required = 1'],
    [historical, source],
  ])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)
  const drafts = prepareBrowserDrafts(files, options, project, errors, root)
  const context = { options, roots: project.getRootFileNames() }

  await prepareTestReads(files, context, root, errors, drafts)

  const draft = drafts.get(active)
  const plain = drafts.get(direct)

  expect(errors.get(active)).toHaveLength(1)
  expect(drafts.size).toBe(2)
  expect(draft?.diagnostics).toEqual([])
  expect(plain?.diagnostics).toEqual([])
  expect(draft?.source).toContain("required(entries[0], 'test value').name")
  expect(plain?.source).toContain("required(entries.at(0), 'test value').name")
  expect(
    guardedMigrationDifference(source, draft?.source ?? '', target),
  ).toBeUndefined()

  for (const skipped of [
    assertion,
    caught,
    assigned,
    collision,
    historical,
    atLimit,
  ]) {
    expect(errors.get(skipped)).toHaveLength(1)
    expect(drafts.has(skipped)).toBe(false)
  }
})

test('checks WoG state guards against the original and the formatted lint budget', async () => {
  const root = join(import.meta.dirname, '../..')
  const target = 'work/browser-tests/wog-town-cases.mts'
  const scenario = join(root, target)
  const long = join(root, 'work/browser-tests/wog-long-cases.mts')
  const body = "await wait(() => goonkMobileState.mode === 'town')"
  const header = 'export async function play(wait, count) {'
  const source = [header, 'count * 2', body, '}'].join('\n')
  const repeated = [header, ...Array<string>(24).fill(body), '}'].join('\n')
  const files = new Map([
    [scenario, source],
    [long, repeated],
  ])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)
  const drafts = prepareBrowserDrafts(files, options, project, errors, root)
  const context = { options, roots: project.getRootFileNames() }
  const before = drafts.get(long)?.source ?? repeated

  await prepareTestReads(files, context, root, errors, drafts)

  const result = drafts.get(scenario)?.source ?? ''

  expect(result).toContain('if (goonkMobileState === undefined)')
  expect(guardedMigrationDifference(source, result, target)).toBeUndefined()
  expect(drafts.get(long)?.source ?? repeated).toBe(before)
})

function scenarioDraft(source: string, target: string): string {
  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )

  return nativeDraft(tree, target)
}

test('guards the first mobile state read inside WoG cases only', () => {
  const direct = "wait(() => goonkMobileState.mode === 'town')"
  const target = 'work/browser-tests/wog-loan-bank-cases.mts'
  const result = scenarioDraft(direct, target)
  const optional = 'wait(() => goonkMobileState?.mode)'
  const conditional = 'wait(() => ready && goonkMobileState.mode)'

  expect(result).toContain('if (goonkMobileState === undefined)')
  expect(guardedMigrationDifference(direct, result, target)).toBeUndefined()
  expect(scenarioDraft(optional, target)).toBe(optional)
  expect(scenarioDraft(conditional, target)).toBe(conditional)
  expect(scenarioDraft(direct, 'work/browser-tests/loan-bank-cases.mts')).toBe(
    direct,
  )
})

test('screens callers with their published declaration and still checks the combined drafts', () => {
  const root = mkdtempSync(join(tmpdir(), 'deepseek-declarations-'))
  const helper = join(root, 'turns.mts')
  const caller = join(root, 'map.mts')
  const source = "import { waitForMap } from './turns.mjs'; waitForMap(1)"
  const draft =
    'export function waitForMap(page: number, timeout: number): void {}'
  const offers = new Map([
    [helper, draft],
    [caller, source],
  ])

  try {
    writeFileSync(
      join(root, 'turns.d.mts'),
      'export function waitForMap(page: number, timeout?: number): void',
    )

    const groups = screeningGroups(offers, true)
    const [callers, helpers] = groups
    const joint = screeningGroups(offers, false)

    if (!callers || !helpers) {
      throw new Error('Expected separate caller and declaration groups')
    }

    const separate = virtualProject(callers, compilerOptions())
    const combined = virtualProject(offers, compilerOptions())
    const errors = combined.getSemanticDiagnostics(
      combined.getSourceFile(caller),
    )

    expect(groups).toHaveLength(2)
    expect(callers).toEqual(new Map([[caller, source]]))
    expect(helpers).toEqual(new Map([[helper, draft]]))
    expect(joint).toEqual([offers])
    expect(
      separate.getSemanticDiagnostics(separate.getSourceFile(caller)),
    ).toEqual([])
    expect(errors.map(({ code }) => code)).toContain(2554)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
