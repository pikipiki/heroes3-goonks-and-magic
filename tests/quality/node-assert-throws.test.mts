import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import typescript from 'typescript'
import { expect, test, vi } from 'vitest'

import {
  checkVirtualTypescript,
  compilerOptions,
  compilerDiagnostics,
} from './mechanical-typescript-project.mts'

const PROBE = fileURLToPath(
  new URL('../node-error-probe.test.mts', import.meta.url),
)
const SAMPLE = [
  "import assert from 'node:assert/strict'",
  "assert.throws(()=>{},undefined,'diagnostic')",
  'assert.throws(()=>{},undefined,123)',
  "assert.throws(123,undefined,'bad')",
  "assert.throws(()=>{},42,'bad')",
].join('\n')

test('preserves Node rejection and the diagnostic when the predicate is absent', () => {
  function fail(): never {
    throw new Error('test failure')
  }

  assert.throws(fail, undefined, 'diagnostic')

  expect(() => assert.throws(() => {}, undefined, 'diagnostic')).toThrow(
    /diagnostic/u,
  )
})

test('accepts a missing predicate only with a callable and a supported message', () => {
  const diagnostics = checkVirtualTypescript(new Map([[PROBE, SAMPLE]]))

  expect(diagnostics.get(PROBE)).toEqual([
    expect.stringMatching(/mts\(3,\d+\): TS2769/u),
    expect.stringMatching(/mts\(4,\d+\): TS2769/u),
    expect.stringMatching(/mts\(5,\d+\): TS2769/u),
  ])
})

test.each([
  ['{', /TS1005/u],
  ['{"compilerOptions":{"nonexistentSetting":true}}', /TS5023/u],
])(
  'rejects invalid virtual project settings from %s',
  (configuration, diagnostic) => {
    const reader = vi
      .spyOn(typescript.sys, 'readFile')
      .mockReturnValueOnce(configuration)

    try {
      expect(compilerOptions).toThrow(diagnostic)
    } finally {
      reader.mockRestore()
    }
  },
)

test('reports compiler errors without a source location', () => {
  const source = fileURLToPath(
    new URL('./node-assert-throws.d.mts', import.meta.url),
  )
  const project = typescript.createProgram([source], {
    types: [],
    noLib: true,
  })

  expect(() => compilerDiagnostics(project)).toThrow(
    /TS2318: Cannot find global type/u,
  )
})
