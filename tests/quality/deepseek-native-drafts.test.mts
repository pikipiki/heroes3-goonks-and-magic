import { nativeDraft } from './deepseek-native-state.mts'
import { resolve } from 'node:path'
import typescript from 'typescript'
import { expect, test } from 'vitest'

import {
  nativeBridgeDraft,
  nativeCommandDraft,
} from './deepseek-native-bridge.mts'
import { browserOutputDraft } from './deepseek-browser-output.mts'
import { browserParameterDraft } from './deepseek-browser-parameters.mts'
import { browserErrorDraft } from './deepseek-browser-errors.mts'
import {
  compilerOptions,
  compilerDiagnostics,
  virtualProject,
} from './mechanical-typescript-project.mts'
import { improvesState, nativeDrafts } from './deepseek-native-drafts.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const TARGET = 'work/browser-tests/example-native-e2e.mts'
const DIRECT =
  "wait(() => goonkMobileState.mode === 'town' && goonkMobileState.ready)"
const MISSING = "TS18048: 'goonkMobileState' is possibly 'undefined'."
const OTHER = 'TS7006: untyped parameter'

function draft(source: string, target = TARGET): string {
  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )

  return nativeDraft(tree, target)
}

test('guards an unconditional first read without modifying its expression', () => {
  const candidate = draft(DIRECT)

  expect(candidate).toContain('if (goonkMobileState === undefined)')
  expect(guardedMigrationDifference(DIRECT, candidate, TARGET)).toBeUndefined()
  expect(draft(candidate)).toBe(candidate)
})

test.each([
  'page.evaluate(() => goonkMobileState.maps.find(match))',
  'wait(() => goonkMobileState.ready ? active : fallback)',
  'p.evaluate(() => ({ unit: goonkMobileState.unit }))',
])('guards the unconditional first read in %s', (source) => {
  const result = draft(source)

  expect(result).toContain('if (goonkMobileState === undefined)')
  expect(guardedMigrationDifference(source, result, TARGET)).toBeUndefined()
})

test.each([
  'page.evaluate(() => goonkMobileState?.maps.find(match))',
  'wait(() => active ? goonkMobileState.ready : fallback)',
  'p.evaluate(() => ({ [key()]: goonkMobileState.unit }))',
  'p.evaluate(() => ({ ...previous, unit: goonkMobileState.unit }))',
  'wait(() => goonkMobileState?.mode)',
  'wait(() => ready && goonkMobileState.mode)',
  'wait(() => ready ? goonkMobileState.mode : null)',
  'wait(() => { check(); return goonkMobileState.mode })',
  'expect(page.evaluate(() => goonkMobileState.mode)).toBeDefined()',
  'unrelated(() => goonkMobileState.mode)',
  'wait(() => goonkMobileState)',
])('leaves %s intact', (source) => {
  expect(draft(source)).toBe(source)
})

test('preserves the original outside native tests', () => {
  expect(draft(DIRECT, 'tests/example.test.mts')).toBe(DIRECT)
})

test('only accepts removal of optional mobile state diagnostics', () => {
  expect(improvesState([MISSING, OTHER], [OTHER])).toBe(true)
  expect(improvesState([MISSING], [])).toBe(true)
  expect(improvesState([MISSING, OTHER], [OTHER, OTHER])).toBe(false)
  expect(improvesState([MISSING, OTHER], [])).toBe(false)
  expect(improvesState([MISSING], [MISSING])).toBe(false)
})

test('rechecks diagnostics from the actual compiler before handing off drafts', () => {
  const root = resolve(import.meta.dirname, '../..')
  const path = resolve(root, TARGET)
  const source =
    'export const read = page.evaluate(() => goonkMobileState.mode)'
  const files = new Map([[path, source]])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)

  const drafts = nativeDrafts(files, options, project, errors, root)
  const result = drafts.get(path)

  expect(result?.source).toBe(draft(source))
  expect(result?.diagnostics.length).toBeLessThan(errors.get(path)?.length ?? 0)
  expect(files.get(path)).toBe(source)
  expect(nativeDrafts(files, options, project, new Map(), root).size).toBe(0)
})

test('checks the wait contract per file and rejects new callback errors', () => {
  const root = resolve(import.meta.dirname, '../..')
  const valid = resolve(root, TARGET)
  const invalid = resolve(root, 'work/browser-tests/invalid-native-e2e.mts')
  const source = [
    "import { chromium } from 'playwright-core'",
    'const page = await (await chromium.launch()).newPage()',
    'const wait = (predicate, argument) => page.waitForFunction(predicate, argument, {timeout: 90000})',
    'await wait(() => true)',
    'await wait(({width}) => width > 1, {width: 2})',
  ].join('\n')
  const mismatch = source.replace('{width: 2}', '{height: 2}')
  const files = new Map([
    [valid, source],
    [invalid, mismatch],
  ])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)

  const drafts = nativeDrafts(files, options, project, errors, root)

  expect(drafts.get(valid)?.source).toContain('wait: NativeWait')
  expect(drafts.get(valid)?.diagnostics).toEqual([])
  expect(drafts.has(invalid)).toBe(false)
  expect(files.get(invalid)).toBe(mismatch)
})

const ERROR_LOG =
  "const errors=[]; page.on('pageerror', fault => errors.push(fault.message))"

test.each([
  [ERROR_LOG, 'string[]'],
  [ERROR_LOG.replaceAll('errors', 'rejects'), 'rejects: string[]'],
  [
    "const navigations=[]; page.on('framenavigated', frame => navigations.push(frame.url()))",
    'navigations: string[]',
  ],
  [
    "const consoleErrors=[]; page.on('console', message => consoleErrors.push(message.text().slice(0, 300)))",
    'consoleErrors: string[]',
  ],
  [
    "const requestFailures=[]; page.on('requestfailed', request => requestFailures.push([url.pathname, request.failure()?.errorText]))",
    'requestFailures: Array<[string, string | undefined]>',
  ],
  [
    ERROR_LOG.replace('fault.message', 'fault.stack'),
    'Array<string | undefined>',
  ],
  [
    ERROR_LOG + '; errors.push({ output, location })',
    "ReturnType<import('playwright-core').ConsoleMessage",
  ],
])('preserves the error collector in %s', (source, contract) => {
  const result = browserErrorDraft(source, TARGET)

  expect(result).toContain(contract)
  expect(guardedMigrationDifference(source, result, TARGET)).toBeUndefined()
  expect(browserErrorDraft(result, TARGET)).toBe(result)
})

test.each([
  ERROR_LOG + '; errors.push(unknownValue)',
  "const navigations=[]; page.on('framenavigated', frame => navigations.push(frame))",
  "const requestFailures=[]; page.on('requestfailed', request => requestFailures.push([url.pathname]))",
  ERROR_LOG + '; { const errors = [] }',
  ERROR_LOG.replace('pageerror', 'unrelated'),
  ERROR_LOG.replace('errors=[]', 'errors: Error[]=[]'),
])('does not guess the error type for %s', (source) => {
  expect(browserErrorDraft(source, TARGET)).toBe(source)
})

test('only removes implicit types for the error list in the collector stage', () => {
  const problem = "TS7005: Variable 'errors' implicitly has an 'any[]' type."

  expect(improvesState([problem], [], 'errors')).toBe(true)
  expect(improvesState([problem, OTHER], [], 'errors')).toBe(false)
  expect(improvesState([problem], [OTHER], 'errors')).toBe(false)
  expect(improvesState([problem], [], 'wait')).toBe(false)
})

const PLAYWRIGHT_IMPORT = "import { chromium } from 'playwright-core'"
const BROWSER_CASE = 'work/browser-tests/case-compare.mts'

test('groups Playwright contracts after imports and preserves execution', () => {
  const source = [
    PLAYWRIGHT_IMPORT,
    "import { expect } from 'playwright/test'",
    'function setup(page, browser) { return browser.newPage() }',
    'function inspect(page) { return page.title() }',
  ].join('\n')

  const result = browserParameterDraft(source, BROWSER_CASE)

  expect(result).toContain(
    "import type { Page, Browser } from 'playwright-core'",
  )
  expect(result).toContain('setup(page: Page, browser: Browser)')
  expect(result).toContain('inspect(page: Page)')
  expect(browserParameterDraft(result, BROWSER_CASE)).toBe(result)
  expect(browserParameterDraft(source, 'tests/example.test.mts')).toBe(source)
  expect(
    guardedMigrationDifference(source, result, BROWSER_CASE),
  ).toBeUndefined()
})

test.each([
  'function setup(page = active) {}',
  'function setup(...browser) {}',
  'function setup(page: CustomPage) {}',
  'function setup({page}) {}',
  'function setup(page?: CustomPage) {}',
  'class Page {} function setup(page) {}',
  'const setup = (page) => page.title()',
])('ignores ambiguous parameters in %s', (body) => {
  const source = PLAYWRIGHT_IMPORT + '\n' + body

  expect(browserParameterDraft(source, TARGET)).toBe(source)
})

test('keeps the previous draft if a parameter contract adds errors', () => {
  const root = resolve(import.meta.dirname, '../..')
  const valid = resolve(root, TARGET)
  const invalid = resolve(root, BROWSER_CASE)
  const source = [
    PLAYWRIGHT_IMPORT,
    'export function listen(page) {',
    'const errors = []',
    "page.on('pageerror', fault => errors.push(fault.message))",
    'return errors',
    '}',
  ].join('\n')
  const mismatch = source.replace(
    'return errors',
    'page.customMethod(); return errors',
  )
  const files = new Map([
    [valid, source],
    [invalid, mismatch],
  ])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)

  const drafts = nativeDrafts(files, options, project, errors, root)

  expect(drafts.get(valid)?.source).toContain('listen(page: Page)')
  expect(drafts.get(valid)?.diagnostics).toEqual([])
  expect(drafts.get(invalid)?.source).toBe(
    browserErrorDraft(mismatch, BROWSER_CASE),
  )
  expect(files.get(invalid)).toBe(mismatch)
})

const ARGS = 'const [workspace, reference, output] = process.argv.slice(2)'
const WRITE = "await writeFile(join(output, 'comparison.json'), result)"
const OUTPUT_ERROR =
  "TS2345: Argument of type 'string | undefined' is not assignable to parameter of type 'string'."

test('guards the first direct output write per block and preserves calls', () => {
  const source = [ARGS, 'if (ready) {', WRITE, WRITE, '}', WRITE].join('\n')
  const result = browserOutputDraft(source, BROWSER_CASE)

  expect(result.match(/if \(output === undefined\)/gu)).toHaveLength(2)
  expect(browserOutputDraft(result, BROWSER_CASE)).toBe(result)
  expect(
    guardedMigrationDifference(source, result, BROWSER_CASE),
  ).toBeUndefined()
  expect(browserOutputDraft(source, 'scripts/tool.mts')).toBe(source)
  expect(browserOutputDraft(WRITE, BROWSER_CASE)).toBe(WRITE)
  expect(improvesState([OUTPUT_ERROR, OTHER], [OTHER], 'output')).toBe(true)
  expect(improvesState([OUTPUT_ERROR, OTHER], [], 'output')).toBe(false)
})

test.each([
  'if (ready) ' + WRITE,
  'ready && ' + WRITE,
  'expect(' + WRITE + ').toBeDefined()',
  WRITE.replace('output', 'directory'),
])('does not lift an output guard above %s', (body) => {
  const source = ARGS + '\n' + body

  expect(browserOutputDraft(source, BROWSER_CASE)).toBe(source)
})

test.each([
  'p.evaluate(args => Module._vcmiMobileCommand(...args), commands)',
  'page.evaluate(() => Module._vcmiMobilePointer(1, 2, 0))',
  'activePage.evaluate(bytes => Module.FS.writeFile(path, bytes), content)',
])('guards the direct native callback in %s', (source) => {
  const result = nativeBridgeDraft(source, TARGET)

  expect(result).toContain('Module === undefined || Module.')

  if (source.includes('Module.FS.writeFile')) {
    expect(result).toContain('Module.FS.writeFile === undefined')
  }

  expect(guardedMigrationDifference(source, result, TARGET)).toBeUndefined()
  expect(nativeBridgeDraft(result, TARGET)).toBe(result)
  expect(nativeBridgeDraft(source, BROWSER_CASE)).toBe(source)
})

test.each([
  'page.evaluate(() => Module?._vcmiMobileCommand())',
  'page.evaluate(() => Module._vcmiMobileCommand?.())',
  'page.evaluate(() => ready && Module._vcmiMobileCommand())',
  'page.evaluate(Module => Module._vcmiMobileCommand(), arg)',
  'page.evaluate(() => Module.FS.readFile(path))',
  'page.waitForFunction(() => Module._vcmiMobileCommand())',
])('preserves optional and unrelated calls in %s', (source) => {
  expect(nativeBridgeDraft(source, TARGET)).toBe(source)
})

const COMMAND =
  '(...args) => page.evaluate(values => Module._vcmiMobileCommand(...values), args)'

test('types only the numeric arguments forwarded to the engine', () => {
  const result = nativeCommandDraft(COMMAND, TARGET)

  expect(result).toBe(COMMAND.replace('...args', '...args: number[]'))
  expect(nativeCommandDraft(result, TARGET)).toBe(result)
  expect(guardedMigrationDifference(COMMAND, result, TARGET)).toBeUndefined()
})

test.each([
  COMMAND.replace('...values', '...others'),
  COMMAND.replace(', args)', ', others)'),
  COMMAND.replace('_vcmiMobileCommand', 'other'),
])('does not infer command arguments for %s', (source) => {
  expect(nativeCommandDraft(source, TARGET)).toBe(source)
})
