import { resolve } from 'node:path'

import typescript from 'typescript'

import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { inferAssignmentAnnotations } from './infer-mechanical-assignments.mts'
import { inferCandidates } from './infer-mechanical-parameters.mts'
import {
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const FILENAME = resolve(import.meta.dirname, 'assignment-probe.mts')
const EXTERNAL = resolve(import.meta.dirname, 'assignment-external.mts')
const OPTIONS = compilerOptions()
const IMPLICIT_VARIABLE = 7034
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

function annotate(
  text: string,
  previousVariables: readonly string[] = [],
): string {
  const sources = new Map([
    [FILENAME, text],
    [EXTERNAL, 'declare const external: number[]'],
  ])
  const project = virtualProject(sources, OPTIONS)
  const source = project.getSourceFile(FILENAME)

  if (!source) {
    throw new Error('Missing fixture source')
  }

  const previousDiagnostics = previousVariables.map((variable) => ({
    file: source,
    start: text.indexOf(variable),
    length: variable.length,
    category: typescript.DiagnosticCategory.Error,
    code: IMPLICIT_VARIABLE,
    messageText: 'Previous implicit variable diagnostic',
  }))

  return inferAssignmentAnnotations(source, project.getTypeChecker(), [
    ...project.getSemanticDiagnostics(source),
    ...previousDiagnostics,
  ])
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

test('keeps the factory type before the language service widens the fixture', () => {
  const original = `
function mountScene() {
  return document.createElement('canvas')
}
let scene
export function mount() {
  scene = mountScene()
}
export function resize() {
  scene.width = 640
}
export function bounds() {
  return scene.getBoundingClientRect()
}
`
  const annotated = inferCandidates(new Map([[FILENAME, original]]), OPTIONS)
  const candidate = annotated.get(FILENAME) ?? original
  const project = virtualProject(new Map([[FILENAME, candidate]]), OPTIONS)

  expect(candidate).toContain('let scene: ReturnType<typeof mountScene>')
  expect(sameErasedModule(original, candidate)).toBe(true)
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

test('leaves property and destructuring assignments without a usable factory', () => {
  const original = `
function openCapture() {
  return { close() { return 'closed' } }
}
let capture
export function receiveCapture(receiver: { capture: ReturnType<typeof openCapture> }) {
  capture = receiver.capture
  const fixture = { capture: openCapture() }
  capture = fixture.capture
  ;({ capture = openCapture() } = {})
  ;({ capture } = fixture)
  ;({ mounted: capture } = { mounted: openCapture() })
}
export function closeCapture() { return capture.close() }
`

  expect(annotate(original)).toBe(original)
})

test('leaves unsupported collection targets and obsolete diagnostics intact', () => {
  const original = `
declare const unknownInput: unknown
let uninitialized
const nonArray = new Set<number>()
const populated = [1]
const annotated: number[] = []
const collected = []
export function record(parameter: number[]) {
  parameter.push(1)
  external.push(1)
  annotated.push(1)
  populated.push(1)
  uninitialized = []
  uninitialized.push(1)
  nonArray.push(1)
  collected.push(unknownInput)
}
export function results() { return [uninitialized, collected] }
`
  const previousVariables = ['uninitialized', 'nonArray', 'populated']

  expect(annotate(original, previousVariables)).toBe(original)
})
