import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { sameErasedModule } from './check-erased-module.mts'
import { inferExistingTypeImports } from './infer-mechanical-type-imports.mts'
import {
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

import type { Program } from 'typescript'

const FILENAME = resolve(import.meta.dirname, 'type-imports-probe.mts')
const OPTIONS = compilerOptions()
const COLD_START_LIMIT = 60_000

function annotateSource(project: Program, filename: string): string {
  const source = project.getSourceFile(filename)

  if (!source) {
    throw new Error('Missing fixture source')
  }

  const checker = project.getTypeChecker()
  const diagnostics = project.getSemanticDiagnostics(source)

  return inferExistingTypeImports(source, checker, diagnostics)
}

function annotate(text: string): string {
  const project = virtualProject(new Map([[FILENAME, text]]), OPTIONS)

  return annotateSource(project, FILENAME)
}

test(
  'imports an inferred type from a module already used by the source',
  () => {
    const original = `import { createHash } from 'node:crypto'
import { basename } from 'node:path'
export function digest(contents) {
  return createHash('sha256').update(contents).digest('hex') + basename('test')
}`
    const inferred = original.replace(
      '(contents)',
      '(contents: BinaryLike): string',
    )
    const candidate = annotate(inferred)
    const project = virtualProject(new Map([[FILENAME, candidate]]), OPTIONS)

    expect(candidate).toContain(`import { basename } from 'node:path'
import type { BinaryLike } from "node:crypto"`)
    expect(sameErasedModule(original, candidate)).toBe(true)
    expect(project.getSemanticDiagnostics()).toEqual([])
  },
  COLD_START_LIMIT,
)

test.each([
  [
    'a missing runtime binding',
    `import { createHash } from 'node:crypto'\nexport const result = BinaryLike`,
  ],
  [
    'a type exported by two used specifiers',
    `import { createHash } from 'node:crypto'\nimport 'crypto'\nexport type Payload = BinaryLike`,
  ],
  [
    'a comment associated with the last import',
    `import { createHash } from 'node:crypto' // retained\nexport type Payload = BinaryLike`,
  ],
])('leaves %s for review', (_label, original) => {
  expect(annotate(original)).toBe(original)
})

test('imports the namespace of an inferred qualified type', () => {
  const original = `import { Linter } from 'eslint'
export function inspect(rule) {
  return { linter: new Linter(), rule }
}`
  const annotated = original.replace('(rule)', '(rule: Rule.RuleModule)')
  const candidate = annotate(annotated)
  const project = virtualProject(new Map([[FILENAME, candidate]]), OPTIONS)

  expect(candidate).toContain('import type { Rule } from "eslint"')
  expect(sameErasedModule(original, candidate)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
})

test('resolves Playwright types for a browser helper that uses the shared runner', () => {
  const original = `import assert from 'node:assert/strict'
export function inspect(page, control) {
  assert(page)
  return control.isVisible()
}`
  const inferred = original.replace(
    '(page, control)',
    '(page: Page, control: Locator)',
  )
  const filename = resolve(
    import.meta.dirname,
    '../../work/browser-tests/typed-probe.mts',
  )
  const sources = new Map([
    [filename, inferred],
    [FILENAME, inferred],
  ])
  const originalProject = virtualProject(sources, OPTIONS)
  const candidate = annotateSource(originalProject, filename)
  const project = virtualProject(new Map([[filename, candidate]]), OPTIONS)

  expect(candidate).toContain(
    'import type { Locator, Page } from "playwright-core"',
  )
  expect(sameErasedModule(original, candidate)).toBe(true)
  expect(project.getSemanticDiagnostics()).toEqual([])
  expect(annotateSource(originalProject, FILENAME)).toBe(inferred)
})
