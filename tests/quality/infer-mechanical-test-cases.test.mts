import { resolve } from 'node:path'

import typescript from 'typescript'
import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { inferVitestCaseTypes } from './infer-mechanical-test-cases.mts'
import {
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const FILENAME = resolve(import.meta.dirname, 'test-cases-probe.mts')
const VITEST_IMPORT = "import { it as scenario } from 'vitest'\n"

function annotate(text: string): string {
  const source = typescript.createSourceFile(
    FILENAME,
    text,
    typescript.ScriptTarget.Latest,
    true,
  )

  return inferVitestCaseTypes(source)
}

test('keeps literal values in a scalar Vitest table', () => {
  const original =
    VITEST_IMPORT +
    `scenario.each(['start', 'center'])('scrolls to %s', (alignment) => {
  document.body.scrollIntoView({ block: alignment })
})`
  const candidate = annotate(original)
  const project = virtualProject(
    new Map([[FILENAME, candidate]]),
    compilerOptions(),
  )

  expect(candidate).toContain('scenario.each<"start" | "center">')
  expect(sameErasedModule(original, candidate)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
})

test('keeps each column of a fixed-width table within the observed values', () => {
  const original =
    "import { it, expect } from 'vitest'\n" +
    `it.each([['en', true, 1], ['fr', false, 1]])('sets %s', () => {})`
  const candidate = annotate(original)
  const project = virtualProject(
    new Map([[FILENAME, candidate]]),
    compilerOptions(),
  )

  expect(candidate).toContain('it.each<["en" | "fr", true | false, 1]>')
  expect(sameErasedModule(original, candidate)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
})

test.each([
  ['a typed table', "scenario.each<string>(['en'])('case', () => {})"],
  ['an empty table', "scenario.each([])('case', () => {})"],
  ['an empty row', "scenario.each([[]])('case', () => {})"],
  [
    'mixed scalar values and rows',
    "scenario.each(['en', ['fr']])('case', () => {})",
  ],
  [
    'rows with different widths',
    "scenario.each([['en'], ['fr', 'fr']])('case', () => {})",
  ],
  [
    'an expression inside a row',
    "scenario.each([[process.env['LANG']]])('case', () => {})",
  ],
  [
    'a dynamic scalar',
    "scenario.each([process.env['LANG']])('case', () => {})",
  ],
  [
    'a dynamic table',
    "scenario.each(Object.keys(process.env))('case', () => {})",
  ],
  ['a computed method', "scenario['each'](['en'])('case', () => {})"],
  ['a call other than each', "scenario.skip('case', () => {})"],
  [
    'a nested call',
    "function outer() { scenario.each(['en'])('case', () => {}) }",
  ],
  ['a method on another object', "scheduler.each(['en'])('case', () => {})"],
  [
    'an oversized table',
    "scenario.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])('case', () => {})",
  ],
])('leaves %s for the strict checker', (_label, statement) => {
  const original = VITEST_IMPORT + statement

  expect(annotate(original)).toBe(original)
})

test('does not specialize identical API spelling imported from another module', () => {
  const original = `import { scenario } from './scheduler.mts'
scenario.each(['en'])('case', () => {})`

  expect(annotate(original)).toBe(original)
})
