import { resolve } from 'node:path'
import typescript from 'typescript'
import { expect, test } from 'vitest'

import {
  compilerOptions,
  compilerDiagnostics,
  virtualProject,
} from './mechanical-typescript-project.mts'
import {
  improvesState,
  nativeDraft,
  nativeDrafts,
} from './deepseek-native-drafts.mts'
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
