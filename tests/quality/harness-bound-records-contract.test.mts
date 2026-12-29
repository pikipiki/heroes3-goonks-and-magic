import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { anonymousProof } from '../../tools/migration-harness/child-coverage-merge/anonymous-coverage.mjs'
import { ignoredConfigAlias } from '../../tools/migration-harness/child-coverage-merge/eslint-config-alias.mjs'

const config = 'file:///tmp/fixture/repo/tests/quality/eslint.config.mjs'

const bound: (
  base: string,
) => base is 'file:///tmp/fixture/repo/tests/quality/eslint.config.mjs' = (
  base: string,
) => base === config

function functionRecord(
  functionName: string,
  startOffset: number,
  endOffset: number,
): {
  functionName: string
  isBlockCoverage: boolean
  ranges: { startOffset: number; endOffset: number; count: number }[]
} {
  return {
    functionName,
    isBlockCoverage: true,
    ranges: [{ startOffset, endOffset, count: 1 }],
  }
}

function scriptRecord(scriptId: string): {
  scriptId: string
  url: ''
  functions: {
    functionName: string
    isBlockCoverage: boolean
    ranges: { startOffset: number; endOffset: number; count: number }[]
  }[]
} {
  return {
    scriptId,
    url: '',
    functions: [
      functionRecord('', 0, 1000),
      functionRecord('', 1, 999),
      functionRecord('validate', 132, 980),
    ],
  }
}

function hashRecord(script: unknown): string {
  return createHash('sha256').update(JSON.stringify(script)).digest('hex')
}

test('only an exact bound configuration mtime alias is accepted', () => {
  expect(ignoredConfigAlias(`${config}?mtime=1797790417272`, bound)).toBe(
    config,
  )

  const invalid = [
    config,
    `${config}?mtime=1&x=2`,
    `${config}?mtime=1#x`,
    `${config}?mtime=-1`,
    `${config}?foo=1`,
    `${config.replace('eslint.config', 'check-staged-lint')}?mtime=1`,
    `${config.replace('/repo/', '/repo/../repo/')}?mtime=1`,
  ]

  for (const url of invalid) expect(ignoredConfigAlias(url, bound)).toBeNull()

  expect(ignoredConfigAlias(`${config}?mtime=1`, () => false)).toBeNull()
})

test('two distinct synthetic anonymous records emit ordered integrity evidence, never counters', () => {
  const first = scriptRecord('12')
  const second = scriptRecord('13')

  expect(anonymousProof([second, first], true)).toEqual([
    { scriptId: '12', sha256: hashRecord(first) },
    { scriptId: '13', sha256: hashRecord(second) },
  ])
  expect(
    anonymousProof([{ ...first, url: 'file:///unknown.mjs' }], false),
  ).toEqual([])
  expect(
    anonymousProof([{ ...first, url: 'file:///unknown.mjs' }], true),
  ).toEqual([])
  expect(anonymousProof([], true)).toEqual([])
})

test('anonymous records outside the exact bound shape are rejected', () => {
  const script = scriptRecord('12')

  expect(() => anonymousProof([script], false)).toThrow('outside bound lint')

  const invalid = [
    [script, script],
    [{ ...script, scriptId: 12 }],
    [{ ...script, scriptId: 'a' }],
    [script, { ...script, url: 'file:///wrong.mjs' }],
    [{ ...script, functions: undefined }],
    [{ ...script, functions: [functionRecord('arbitrary', 0, 1)] }],
    [
      {
        ...script,
        functions: script.functions.map((entry) => ({
          ...entry,
          functionName: 'wrong',
        })),
      },
    ],
  ]

  for (const records of invalid)
    expect(() => anonymousProof(records, true)).toThrow('unexpected anonymous')

  expect(() =>
    anonymousProof(
      [
        {
          ...script,
          functions: [
            functionRecord('', 0, 1000),
            functionRecord('', 1, 999),
            functionRecord('validate', 132, 1001),
          ],
        },
      ],
      true,
    ),
  ).toThrow('boundaries')
  expect(
    anonymousProof(
      [
        {
          ...script,
          functions: [
            ...script.functions.slice(0, 2),
            functionRecord('validate', 132, 981),
          ],
        },
      ],
      true,
    )[0].sha256,
  ).not.toBe(hashRecord(script))
})
