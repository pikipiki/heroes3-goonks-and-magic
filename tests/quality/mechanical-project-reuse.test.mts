import { resolve } from 'node:path'
import { expect, test } from 'vitest'

import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const API_FILE = resolve(import.meta.dirname, 'shared-score.mts')
const READER_FILE = resolve(import.meta.dirname, 'read-score.mts')
const CALL = "import {score} from './shared-score.mts'\nscore(1)"

test('rechecks the unchanged caller when a virtual function changes parameter type', () => {
  const options = compilerOptions()
  const files = new Map([
    [API_FILE, 'export function score(input:number){return input}'],
    [READER_FILE, CALL],
  ])
  const original = virtualProject(files, options)
  const reader = original.getSourceFile(READER_FILE)
  const originalErrors = compilerDiagnostics(original, new Set(files.keys()))

  files.set(API_FILE, 'export function score(input:string){return input}')

  const revised = virtualProject(files, options)
  const errors = compilerDiagnostics(revised, new Set(files.keys()))
  const fresh = virtualProject(files, { ...options })
  const independent = compilerDiagnostics(fresh, new Set(files.keys()))

  expect(originalErrors.size).toBe(0)
  expect(reader).toBeDefined()
  expect(revised.getSourceFile(READER_FILE)).toBe(reader)
  expect(revised.getSourceFile(API_FILE)).not.toBe(
    original.getSourceFile(API_FILE),
  )
  expect(errors.get(READER_FILE)?.[0]).toContain('TS2345')
  expect(errors).toEqual(independent)
})
