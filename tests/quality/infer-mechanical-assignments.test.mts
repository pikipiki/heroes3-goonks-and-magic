import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { inferAssignmentAnnotations } from './infer-mechanical-assignments.mts'
import {
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const FILENAME = resolve(import.meta.dirname, 'assignment-probe.mts')
const OPTIONS = compilerOptions()
const HOOKS = `
function openCapture() {
  return { close() { return 'closed' } }
}
async function configureCapture() {
  return openCapture()
}
let capture
export async function receiveCapture() {
  capture = await configureCapture()
}
export function closeCapture() {
  return capture.close()
}
`

function annotate(text: string): string {
  const sources = new Map([[FILENAME, text]])
  const project = virtualProject(sources, OPTIONS)
  const source = project.getSourceFile(FILENAME)

  if (!source) {
    throw new Error('Missing fixture source')
  }

  return inferAssignmentAnnotations(
    source,
    project.getTypeChecker(),
    project.getSemanticDiagnostics(source),
  )
}

test('uses the awaited factory return type without changing hook execution', () => {
  const annotated = annotate(HOOKS)
  const project = virtualProject(new Map([[FILENAME, annotated]]), OPTIONS)

  expect(annotated).toContain(
    'let capture: Awaited<ReturnType<typeof configureCapture>>',
  )
  expect(sameErasedModule(HOOKS, annotated)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
})

test('leaves mixed and non-factory assignments for manual review', () => {
  const original = HOOKS.replace(
    'capture = await configureCapture()',
    'capture = await configureCapture()\n  capture = { close: () => 1 }',
  )

  expect(annotate(original)).toBe(original)
})

test('uses the return field selected by a destructured assignment', () => {
  const original = HOOKS.replace(
    'return openCapture()',
    'return { mounted: openCapture() }',
  ).replace(
    'capture = await configureCapture()',
    'const { mounted: activeCapture } = await configureCapture()\n  capture = activeCapture',
  )
  const annotated = annotate(original)
  const project = virtualProject(new Map([[FILENAME, annotated]]), OPTIONS)

  expect(annotated).toContain(
    'let capture: Awaited<ReturnType<typeof configureCapture>>["mounted"]',
  )
  expect(sameErasedModule(original, annotated)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
})

test.each([
  ['direct destructuring', ';({ capture } = await configureCapture())'],
  [
    'access through a constant',
    'const fixture = await configureCapture()\n  capture = fixture.capture',
  ],
])('uses the factory field for %s', (label, assignment) => {
  const original = HOOKS.replace(
    'return openCapture()',
    'return { capture: openCapture() }',
  ).replace('capture = await configureCapture()', assignment)
  const annotated = annotate(original)
  const project = virtualProject(new Map([[FILENAME, annotated]]), OPTIONS)

  expect(annotated, label).toContain(
    'let capture: Awaited<ReturnType<typeof configureCapture>>["capture"]',
  )
  expect(sameErasedModule(original, annotated)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
})

test('uses the factory return type of a synchronous assignment', () => {
  const original = HOOKS.replace('await configureCapture()', 'openCapture()')
  const annotated = annotate(original)

  expect(annotated).toContain('let capture: ReturnType<typeof openCapture>')
  expect(sameErasedModule(original, annotated)).toBe(true)
})

test.each([
  ['a file with no implicit variables', 'export const known = 1'],
  [
    'an object method',
    HOOKS.replace(
      'await configureCapture()',
      '({ openCapture }).openCapture()',
    ),
  ],
  [
    'a factory local to the hook',
    HOOKS.replace(
      'capture = await configureCapture()',
      'const localFactory = () => openCapture()\n  capture = localFactory()',
    ),
  ],
  [
    'an unsafe return',
    'declare function openUnknown(): unknown\n' +
      HOOKS.replace('await configureCapture()', 'openUnknown()'),
  ],
  [
    'a plain alias',
    HOOKS.replace(
      'capture = await configureCapture()',
      'const activeCapture = openCapture()\n  capture = activeCapture',
    ),
  ],
  [
    'property access through a mutable fixture',
    HOOKS.replace(
      'return openCapture()',
      'return { capture: openCapture() }',
    ).replace(
      'capture = await configureCapture()',
      'let fixture = await configureCapture()\n  capture = fixture.capture',
    ),
  ],
  [
    'an array pattern',
    HOOKS.replace(
      'capture = await configureCapture()',
      'const [activeCapture] = [openCapture()]\n  capture = activeCapture',
    ),
  ],
  [
    'a default in a binding pattern',
    HOOKS.replace(
      'capture = await configureCapture()',
      'const { activeCapture = openCapture() } = {}\n  capture = activeCapture',
    ),
  ],
  [
    'a binding with an inline source instead of a named factory',
    HOOKS.replace(
      'capture = await configureCapture()',
      'const { activeCapture } = { activeCapture: openCapture() }\n  capture = activeCapture',
    ),
  ],
])('leaves %s for the existing checker', (label, original) => {
  expect(annotate(original), label).toBe(original)
})

test('annotates two hook variables and leaves destructured parameters alone', () => {
  const original = HOOKS.replace(
    'let capture',
    `let capture
let secondCapture
let parameterCapture
let existingCapture = openCapture()
let initialized = openCapture()
export function copyCapture({ mounted = openCapture() }) {
  parameterCapture = mounted
  existingCapture = openCapture()
  initialized = openCapture()
}
export function readParameterCapture() { return parameterCapture.close() }
export function replaceParameter(capture = openCapture()) {
  capture = openCapture()
}
export function closeSecondCapture() { return secondCapture.close() }`,
  ).replace(
    'capture = await configureCapture()',
    'capture = await configureCapture()\n  secondCapture = openCapture()',
  )
  const annotated = annotate(original)

  expect(annotated).toContain(
    'let capture: Awaited<ReturnType<typeof configureCapture>>',
  )
  expect(annotated).toContain(
    'let secondCapture: ReturnType<typeof openCapture>',
  )
  expect(annotated).toContain('let parameterCapture\n')
  expect(sameErasedModule(original, annotated)).toBe(true)
})

const COLLECTED = `
const collected = []
export function record() { collected.push('ready', 1) }
export function results() { return collected }
`

test('infers an empty array from concrete elements collected inside a callback', () => {
  const annotated = annotate(COLLECTED)
  const project = virtualProject(new Map([[FILENAME, annotated]]), OPTIONS)

  expect(annotated).toContain('const collected: Array<string | number> = []')
  expect(sameErasedModule(COLLECTED, annotated)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
})

test('leaves collection writes with unseen spread elements for review', () => {
  const original = COLLECTED.replace(
    "record() { collected.push('ready', 1) }",
    "record(values: string[]) { collected.push('ready', ...values) }",
  )

  expect(annotate(original)).toBe(original)
})
