import { resolve } from 'node:path'
import { expect, test } from 'vitest'

import { scenarioParameterDraft } from './deepseek-browser-parameters.mts'
import { nativeDrafts } from './deepseek-native-drafts.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const ROOT = resolve(import.meta.dirname, '../..')
const TARGET = 'work/browser-tests/wog-four-lots-example.mts'
const HEADER = "import assert from 'node:assert/strict'\n"
const SOURCE =
  HEADER +
  'async function run(page, command, mapTile) { await command(page, 1, 2); await mapTile(page, 1, 2, 1); assert(page.title()) }'

test('keeps command and tile types local to WoG scenarios', () => {
  const draft = scenarioParameterDraft(SOURCE, TARGET)

  expect(draft).toContain('command: FourLotsCommand, mapTile: FourLotsTile')
  expect(guardedMigrationDifference(SOURCE, draft, TARGET)).toBeUndefined()
  expect(scenarioParameterDraft(draft, TARGET)).toBe(draft)
  expect(scenarioParameterDraft(SOURCE, 'work/browser-tests/other.mts')).toBe(
    SOURCE,
  )
})

test.each([
  'function run(command = fallback) {}',
  'function run(...command) {}',
  'function run({mapTile}) {}',
  'function run(command: LocalCommand) {}',
  'class FourLotsCommand {} function run(command) {}',
])('ignores ambiguous scenario bindings in %s', (body) => {
  const source = HEADER + body

  expect(scenarioParameterDraft(source, TARGET)).toBe(source)
})

test('retains the independent command draft only for compatible calls', () => {
  const valid = resolve(ROOT, TARGET)
  const invalid = valid.replace('example', 'invalid')
  const excess = valid.replace('example', 'excess')
  const source = SOURCE.replace('page.title()', 'page.unavailable()')
  const files = new Map([
    [valid, source],
    [invalid, source.replace('page, 1, 2)', "page, 1, 'text')")],
    [excess, source.replace('page, 1, 2)', 'page, 1, 2, 1, 2, 1, 2, 1)')],
  ])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)

  const drafts = nativeDrafts(files, options, project, errors, ROOT)

  expect(drafts.get(valid)?.source).toContain('page, command: FourLotsCommand')
  expect(drafts.get(valid)?.diagnostics).toHaveLength(1)
  expect(drafts.get(valid)?.diagnostics[0]).toContain("Parameter 'page'")
  expect(drafts.has(invalid)).toBe(false)
  expect(drafts.has(excess)).toBe(false)
})

test('isolates a draft that changes diagnostics in an importing file', () => {
  const valid = resolve(ROOT, TARGET)
  const shared = valid.replace('example', 'shared')
  const consumer = resolve(ROOT, 'work/browser-tests/consumer.mts')
  const helper = HEADER + 'export function execute(command) { return command }'
  const call =
    "import {execute} from './wog-four-lots-shared.mts'\nexecute('invalid')"
  const files = new Map([
    [shared, helper],
    [valid, helper],
    [consumer, call],
  ])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)

  const drafts = nativeDrafts(files, options, project, errors, ROOT)

  expect(errors.has(consumer)).toBe(false)
  expect([...drafts.keys()]).toEqual([valid])
  expect(drafts.get(valid)?.diagnostics).toEqual([])
  expect(files.get(shared)).toBe(helper)
})
