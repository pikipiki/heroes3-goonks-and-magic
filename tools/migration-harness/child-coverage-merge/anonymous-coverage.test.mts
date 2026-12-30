import { test } from 'node:test'
import assert from 'node:assert/strict'
import { anonymousProof } from './anonymous-coverage.mjs'
const f = (functionName: string, startOffset: number, endOffset: number) => ({
  functionName,
  isBlockCoverage: true,
  ranges: [{ startOffset, endOffset, count: 1 }],
})
const script = {
  scriptId: '12',
  url: '',
  functions: [f('', 0, 1000), f('', 1, 999), f('validate', 132, 980)],
}
test('only accounts for anonymous records in a bound lint context; never emits counters', () => {
  const proof = anonymousProof([script], true)
  if (proof[0] === undefined) {
    throw new Error('Missing anonymous script proof')
  }
  assert.deepEqual(Object.keys(proof[0]), ['scriptId', 'sha256'])
  assert.match(proof[0].sha256, /^[a-f0-9]{64}$/u)
  assert.throws(() => anonymousProof([script], false), /outside bound lint/)
  assert.throws(
    () => anonymousProof([script, script], true),
    /unexpected anonymous/,
  )
  assert.throws(
    () =>
      anonymousProof([{ ...script, functions: [f('arbitrary', 0, 1)] }], true),
    /unexpected anonymous/,
  )
  assert.throws(
    () =>
      anonymousProof(
        [
          {
            ...script,
            functions: [
              f('', 0, 1000),
              f('', 1, 999),
              f('validate', 132, 1001),
            ],
          },
        ],
        true,
      ),
    /boundaries/,
  )
  assert.deepEqual(
    anonymousProof([{ ...script, url: 'file:///unknown.mjs' }], true),
    [],
  )
  const changedProof = anonymousProof(
    [
      {
        ...script,
        functions: [...script.functions.slice(0, 2), f('validate', 132, 981)],
      },
    ],
    true,
  )[0]
  if (changedProof === undefined) {
    throw new Error('Missing changed anonymous script proof')
  }
  assert.notEqual(changedProof.sha256, proof[0].sha256)
})
