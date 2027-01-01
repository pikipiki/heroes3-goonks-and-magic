import { resolve } from 'node:path'
import { expect, test } from 'vitest'

import {
  scenarioParameterDraft,
  screenParameterDraft,
} from './deepseek-browser-parameters.mts'
import { improvesState, nativeDrafts } from './deepseek-native-drafts.mts'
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

test('narrows mandatory WoG state reads and leaves optional probes unchanged', () => {
  const valid = resolve(ROOT, TARGET)
  const first = 'page.evaluate(() => goonkMobileState.mode)'
  const optional = 'page.evaluate(() => goonkMobileState?.day)'
  const source = [
    "import { chromium } from 'playwright-core'",
    'const page = await (await chromium.launch()).newPage()',
    first,
    optional,
  ].join('\n')
  const files = new Map([[valid, source]])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)

  const result = nativeDrafts(files, options, project, errors, ROOT).get(valid)

  expect(errors.get(valid)).toHaveLength(1)
  expect(result?.source).toContain('if (goonkMobileState === undefined)')
  expect(result?.source).toContain(optional)
  expect(result?.diagnostics).toEqual([])
})

test('types the two save arguments and rejects incompatible save tags', () => {
  const valid = resolve(ROOT, TARGET)
  const invalid = valid.replace('example', 'mistyped')
  const source = [
    "import { readCompletedNativeSave } from './native-save-completed.mjs'",
    "import type { Page } from 'playwright-core'",
    "import type { FourLotsCommand } from './wog-four-lots.types.mts'",
    'declare const page: Page',
    'declare const command: FourLotsCommand',
    'const bytes: Buffer = await readCompletedNativeSave(page, (...args) => command(page, ...args), {tag: 1})',
  ].join('\n')
  const files = new Map([
    [valid, source],
    [invalid, source.replace('tag: 1', "tag: 'wrong'")],
  ])
  const project = virtualProject(files, compilerOptions())

  const errors = compilerDiagnostics(project)

  expect(errors.has(valid)).toBe(false)
  expect(errors.get(invalid)).toHaveLength(1)
  expect(errors.get(invalid)?.[0]).toContain('TS2322')
})

test('accepts a resolved wait arity mismatch only for the native callback', () => {
  const valid = resolve(ROOT, 'work/browser-tests/experience-native-e2e.mts')
  const receiver = resolve(ROOT, 'work/browser-tests/experience-receiver.mts')
  const contract = [
    "import type { runSignedExperience } from './wog-henchmen-signed-experience-cases.mjs'",
    "export declare function accept(context: Pick<Parameters<typeof runSignedExperience>[0], 'wait'>): void",
  ].join('\n')
  const source = [
    "import { chromium } from 'playwright-core'",
    "import { accept } from './experience-receiver.mts'",
    'const page = await (await chromium.launch()).newPage()',
    'const wait = (check, argument, timeout = 90000) => page.waitForFunction(check, argument, {timeout})',
    'accept({wait})',
    'await wait(() => true)',
  ].join('\n')
  const files = new Map([
    [valid, source],
    [receiver, contract],
  ])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)
  const mismatch =
    errors.get(valid)?.find((message) => message.includes('TS2322:')) ?? ''
  const unrelated = mismatch.replace('NativeWaitResult', 'Promise<void>')

  const drafts = nativeDrafts(files, options, project, errors, ROOT)

  expect(mismatch).toContain('NativeWaitResult')
  expect(improvesState([unrelated], [], 'wait')).toBe(false)
  expect(improvesState([mismatch], [unrelated], 'wait')).toBe(false)
  expect(improvesState([mismatch], [], 'parameters')).toBe(false)
  expect(drafts.get(valid)?.source).toContain('wait: TimedNativeWait')
  expect(drafts.get(valid)?.diagnostics).toEqual([])
})

const COMPARISON = 'work/browser-tests/room-compare.mts'
const QUALIFICATION = 'work/browser-tests/qualify-room.mts'
const SCREEN_SOURCE =
  HEADER +
  'function observe(locale, source, viewport) { assert(locale && source && viewport.width) }'

test.each([COMPARISON, QUALIFICATION])(
  'reuses screen contracts in %s',
  (target) => {
    const draft = screenParameterDraft(SCREEN_SOURCE, target)

    expect(draft).toContain(
      "import type { ScreenViewport } from './qualify-screen-capture.types.mts'",
    )
    expect(draft).toContain(
      'observe(locale: string, source: string, viewport: ScreenViewport)',
    )
    expect(
      guardedMigrationDifference(SCREEN_SOURCE, draft, target),
    ).toBeUndefined()
    expect(screenParameterDraft(draft, target)).toBe(draft)
  },
)

test('keeps primitives local and avoids collisions and unrelated paths', () => {
  const source = HEADER + 'function fixture(locale) { assert(locale) }'
  const collision = 'class ScreenViewport {}\n' + SCREEN_SOURCE

  expect(screenParameterDraft(source, COMPARISON)).toBe(
    HEADER + 'function fixture(locale: string) { assert(locale) }',
  )
  expect(screenParameterDraft(collision, COMPARISON)).toBe(collision)
  expect(screenParameterDraft(SCREEN_SOURCE, TARGET)).toBe(SCREEN_SOURCE)
})

test('discards a screen draft when the source is not a directory string', () => {
  const path = resolve(ROOT, COMPARISON)
  const source = HEADER + 'function fixture(source) { assert(source.read()) }'
  const files = new Map([[path, source]])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)
  const drafts = nativeDrafts(files, options, project, errors, ROOT)

  expect(errors.get(path)?.join(' ')).toContain('TS7006')
  expect(drafts.has(path)).toBe(false)
})

const ROOTS = 'const [workspace, reference, output] = process.argv.slice(2)\n'
const SAMPLE =
  'async function sample(page, source, locale) { return labels[locale] + source }\n'
const PAIR =
  'for (const source of [reference, workspace]) { await sample(page, source, locale) }'

test('guards each comparison root without widening language keys', () => {
  const source = HEADER + ROOTS + SAMPLE + PAIR
  const draft = screenParameterDraft(source, COMPARISON)

  expect(draft).toContain('sample(page, source: string, locale)')
  expect(draft).toContain('if (source === undefined)')
  expect(draft).not.toContain('if (workspace')
  expect(guardedMigrationDifference(source, draft, COMPARISON)).toBeUndefined()
  expect(screenParameterDraft(draft, COMPARISON)).toBe(draft)
})

test('guards the two required roots only for a paired comparison', () => {
  const single =
    HEADER +
    ROOTS +
    'async function sample(source, viewport) { return source }\nawait sample(reference, viewport)'
  const quoted = single + "\nconst text = 'await sample(workspace, viewport)'"
  const source = single + '\nawait sample(workspace, viewport)'
  const draft = screenParameterDraft(source, COMPARISON)

  expect(draft).toContain('workspace === undefined || reference === undefined')
  expect(guardedMigrationDifference(source, draft, COMPARISON)).toBeUndefined()
  expect(screenParameterDraft(single, COMPARISON)).not.toContain('throw')
  expect(screenParameterDraft(quoted, COMPARISON)).not.toContain('throw')
})

test('narrows native save nodes by their encoded kind before reading mine reserves', () => {
  const valid = resolve(ROOT, TARGET)
  const wrongKind = valid.replace('example', 'wrong-kind')
  const absentField = valid.replace('example', 'absent-field')
  const source = [
    "import { nativeJsonSubtree } from './native-save-json-proof.mjs'",
    'declare const bytes: Buffer',
    "const { node } = nativeJsonSubtree(bytes, 'limitedMines')",
    "if (node.type !== 5) throw Error('Expected object')",
    'const entry = node.value[0]',
    "if (entry === undefined) throw Error('Missing field')",
    "if (entry.node.type !== 6) throw Error('Expected integer')",
    'const reserve: number = entry.node.value',
  ].join('\n')
  const files = new Map([
    [valid, source],
    [wrongKind, source.replace('type !== 6', 'type !== 3')],
    [
      absentField,
      source.replace(
        "if (entry === undefined) throw Error('Missing field')",
        '',
      ),
    ],
  ])

  const diagnostics = compilerDiagnostics(
    virtualProject(files, compilerOptions()),
  )

  expect(diagnostics.has(valid)).toBe(false)
  expect(diagnostics.get(wrongKind)).toHaveLength(1)
  expect(diagnostics.get(wrongKind)?.[0]).toContain('TS2322')
  expect(diagnostics.get(absentField)?.[0]).toContain('TS18048')
})
