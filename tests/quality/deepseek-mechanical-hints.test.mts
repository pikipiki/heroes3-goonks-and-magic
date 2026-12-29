import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { mechanicalHints } from './deepseek-mechanical-hints.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const FILENAME = resolve(import.meta.dirname, 'mechanical-hints-probe.mts')
const OPTIONS = compilerOptions()

test('reports only inferred changes that remove errors and retain the executable code', () => {
  const original = 'export function increment(amount) { return amount + 1 }'
  const sources = new Map([[FILENAME, original]])
  const diagnostics = compilerDiagnostics(virtualProject(sources, OPTIONS))
  const result = mechanicalHints(sources, OPTIONS, diagnostics).get(FILENAME)
  const annotation = result?.annotations[0]

  expect(diagnostics.get(FILENAME)).toHaveLength(1)
  expect(annotation?.line).toBe(1)
  expect(annotation?.before).toBe(original)
  expect(annotation?.after).toContain('amount: number')
  expect(sameErasedModule(original, annotation?.after ?? '')).toBe(true)
  expect(result?.remainingDiagnostics).toEqual([])
})

test('leaves a candidate without compiler improvement for review', () => {
  const original = 'export function read(input) { return input.whatever }'
  const sources = new Map([[FILENAME, original]])
  const diagnostics = compilerDiagnostics(virtualProject(sources, OPTIONS))

  expect(diagnostics.get(FILENAME)).toHaveLength(1)
  expect(mechanicalHints(sources, OPTIONS, diagnostics).has(FILENAME)).toBe(
    false,
  )
})

test('provides an erased array type to the offer preparer', () => {
  const original = [
    'const recorded = []',
    "export function record() { recorded.push('ready') }",
    'export function read() { return recorded }',
  ].join('\n')
  const sources = new Map([[FILENAME, original]])
  const diagnostics = compilerDiagnostics(virtualProject(sources, OPTIONS))
  const result = mechanicalHints(sources, OPTIONS, diagnostics).get(FILENAME)
  const annotation = result?.annotations[0]

  expect(annotation?.line).toBe(1)
  expect(annotation?.after).toMatch(
    /^const recorded: (?:Array<string>|string\[\]) = \[\]$/u,
  )
  expect(result?.remainingDiagnostics).toEqual([])
})
