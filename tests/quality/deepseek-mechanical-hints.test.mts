import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import {
  mechanicalHints,
  prepareBrowserDrafts,
} from './deepseek-mechanical-hints.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const INCREMENT = resolve(import.meta.dirname, 'increment-probe.mts')
const UNKNOWN_INPUT = resolve(import.meta.dirname, 'unknown-input-probe.mts')
const RECORDED = resolve(import.meta.dirname, 'recorded-probe.mts')
const ARROW = resolve(import.meta.dirname, 'multi-parameter-probe.mts')
const ARROW_SOURCE =
  'export const wrap = (primary, secondary) => ({ primary, secondary })'
const OUTSIDE_BROWSER = resolve(
  import.meta.dirname,
  'outside-browser-probe.mts',
)
const INCREMENT_SOURCE =
  'export function increment(amount) { return amount + 1 }'
const BROWSER_CASES = [
  { label: 'role', method: 'getByRole("button")', count: 1 },
  { label: 'screenshot', method: 'screenshot()', count: 1 },
  {
    label: 'response',
    method: 'waitForResponse((response) => response.ok())',
    count: 2,
  },
  { label: 'workers', method: 'workers()', count: 1 },
].map(({ label, method, count }) => {
  const filename = resolve(
    import.meta.dirname,
    `../../work/browser-tests/${label}-probe.mts`,
  )
  const original = `export function readPage(page) { return page.${method} }`

  return { filename, original, method, count }
})
const BROWSER_SOURCES = BROWSER_CASES.map(
  ({ filename, original }): [string, string] => [filename, original],
)
const CORE_SOURCES = new Map([
  [INCREMENT, INCREMENT_SOURCE],
  [ARROW, ARROW_SOURCE],
  [UNKNOWN_INPUT, 'export function read(input) { return input.whatever }'],
  [
    RECORDED,
    [
      'const recorded = []',
      "export function record() { recorded.push('ready') }",
      'export function read() { return recorded }',
    ].join('\n'),
  ],
  [
    OUTSIDE_BROWSER,
    'export function button(page) { return page.getByRole("button") }',
  ],
])

function reviewFixtures(sources: ReadonlyMap<string, string>): {
  diagnostics: ReturnType<typeof compilerDiagnostics>
  results: ReturnType<typeof mechanicalHints>
} {
  const options = { ...compilerOptions(), types: [] }
  const project = virtualProject(sources, options)
  const diagnostics = compilerDiagnostics(project, new Set(sources.keys()))
  const results = mechanicalHints(sources, options, diagnostics)

  return { diagnostics, results }
}

let coreReview: ReturnType<typeof reviewFixtures> | undefined
let browserReview: ReturnType<typeof reviewFixtures> | undefined

function reviewCore(): ReturnType<typeof reviewFixtures> {
  coreReview ??= reviewFixtures(CORE_SOURCES)

  return coreReview
}

function reviewBrowser(): ReturnType<typeof reviewFixtures> {
  browserReview ??= reviewFixtures(new Map(BROWSER_SOURCES))

  return browserReview
}

test('reports only inferred changes that remove errors and retain the executable code', () => {
  const { diagnostics, results } = reviewCore()
  const result = results.get(INCREMENT)
  const annotation = result?.annotations[0]

  expect(diagnostics.get(INCREMENT)).toHaveLength(1)
  expect(annotation?.line).toBe(1)
  expect(annotation?.before).toBe(INCREMENT_SOURCE)
  expect(annotation?.after).toContain('amount: number')
  expect(sameErasedModule(INCREMENT_SOURCE, annotation?.after ?? '')).toBe(true)
  expect(result?.remainingDiagnostics).toEqual([])
})

test('leaves a candidate without compiler improvement for review', () => {
  const { diagnostics, results } = reviewCore()

  expect(diagnostics.get(UNKNOWN_INPUT)).toHaveLength(1)
  expect(results.has(UNKNOWN_INPUT)).toBe(false)
})

test('provides an erased array type to the offer preparer', () => {
  const { results } = reviewCore()
  const result = results.get(RECORDED)
  const annotation = result?.annotations[0]

  expect(annotation?.line).toBe(1)
  expect(annotation?.after).toMatch(
    /^const recorded: (?:Array<string>|string\[\]) = \[\]$/u,
  )
  expect(result?.remainingDiagnostics).toEqual([])
})

test.each(BROWSER_CASES)(
  'infers a Playwright Page from $method in browser scripts',
  ({ filename, original, count }) => {
    const { diagnostics, results } = reviewBrowser()
    const result = results.get(filename)
    const annotation = result?.annotations[0]

    expect(diagnostics.get(filename)).toHaveLength(count)
    expect(annotation?.after).toContain('page: import("playwright-core").Page')
    expect(sameErasedModule(original, annotation?.after ?? '')).toBe(true)
    expect(result?.remainingDiagnostics).toEqual([])
  },
)

test('does not apply the Playwright contract outside the browser scripts', () => {
  const { results } = reviewCore()

  expect(results.has(OUTSIDE_BROWSER)).toBe(false)
})

test('keeps multiple arrow parameters inside the existing parenthesis pair', () => {
  const { results } = reviewCore()
  const result = results.get(ARROW)
  const annotation = result?.annotations[0]

  expect(annotation?.after).toContain('(primary: unknown, secondary: unknown)')
  expect(sameErasedModule(ARROW_SOURCE, annotation?.after ?? '')).toBe(true)
  expect(result?.remainingDiagnostics).toEqual([])
})

test('keeps only primitive browser annotations compatible with all consumers', () => {
  const root = resolve(import.meta.dirname, '../..')
  const directory = resolve(root, 'work/browser-tests')
  const valid = resolve(directory, 'increment-probe.mts')
  const shared = resolve(directory, 'shared-probe.mts')
  const consumer = resolve(directory, 'consumer-probe.mts')
  const unknownInput = resolve(directory, 'unknown-probe.mts')
  const files = new Map([
    [valid, INCREMENT_SOURCE],
    [shared, INCREMENT_SOURCE],
    [
      consumer,
      "import { increment } from './shared-probe.mts'\nincrement('text')",
    ],
    [unknownInput, 'export function keep(value) { return value }'],
    [INCREMENT, INCREMENT_SOURCE],
  ])
  const options = { ...compilerOptions(), types: [] }
  const project = virtualProject(files, options)
  const diagnostics = compilerDiagnostics(project)
  const results = prepareBrowserDrafts(
    files,
    options,
    project,
    diagnostics,
    root,
  )
  const accepted = results.get(valid)

  expect(diagnostics.has(consumer)).toBe(false)
  expect(diagnostics.get(shared)).toHaveLength(1)
  expect(accepted?.source).toContain('amount: number')
  expect(accepted?.diagnostics).toEqual([])
  expect(sameErasedModule(INCREMENT_SOURCE, accepted?.source ?? '')).toBe(true)
  expect(results.has(shared)).toBe(false)
  expect(results.has(unknownInput)).toBe(false)
  expect(results.has(INCREMENT)).toBe(false)
})
