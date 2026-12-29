import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { mechanicalHints } from './deepseek-mechanical-hints.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const INCREMENT = resolve(import.meta.dirname, 'increment-probe.mts')
const UNKNOWN_INPUT = resolve(import.meta.dirname, 'unknown-input-probe.mts')
const RECORDED = resolve(import.meta.dirname, 'recorded-probe.mts')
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
const SOURCES = new Map([
  [INCREMENT, INCREMENT_SOURCE],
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
  ...BROWSER_SOURCES,
])

function reviewFixtures(): {
  diagnostics: ReturnType<typeof compilerDiagnostics>
  results: ReturnType<typeof mechanicalHints>
} {
  const options = compilerOptions()
  const diagnostics = compilerDiagnostics(virtualProject(SOURCES, options))
  const results = mechanicalHints(SOURCES, options, diagnostics)

  return { diagnostics, results }
}

let fixtureReview: ReturnType<typeof reviewFixtures> | undefined

function review(): ReturnType<typeof reviewFixtures> {
  fixtureReview ??= reviewFixtures()

  return fixtureReview
}

test('reports only inferred changes that remove errors and retain the executable code', () => {
  const { diagnostics, results } = review()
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
  const { diagnostics, results } = review()

  expect(diagnostics.get(UNKNOWN_INPUT)).toHaveLength(1)
  expect(results.has(UNKNOWN_INPUT)).toBe(false)
})

test('provides an erased array type to the offer preparer', () => {
  const { results } = review()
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
    const { diagnostics, results } = review()
    const result = results.get(filename)
    const annotation = result?.annotations[0]

    expect(diagnostics.get(filename)).toHaveLength(count)
    expect(annotation?.after).toContain('page: import("playwright-core").Page')
    expect(sameErasedModule(original, annotation?.after ?? '')).toBe(true)
    expect(result?.remainingDiagnostics).toEqual([])
  },
)

test('does not apply the Playwright contract outside the browser scripts', () => {
  const { results } = review()

  expect(results.has(OUTSIDE_BROWSER)).toBe(false)
})
