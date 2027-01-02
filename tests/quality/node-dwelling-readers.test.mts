import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'

import {
  closureActor,
  dwellingFields,
  readClosureFile,
} from './node-dwelling-readers.mts'

const SOURCE_ACTOR = 305
const OTHER_ACTOR = 325

test('keeps the first reviewed actor and refuses an absent actor', () => {
  const first = { sourceId: SOURCE_ACTOR, obligations: [], services: [] }
  const actors = [{ ...first, sourceId: OTHER_ACTOR }, first, { ...first }]

  expect(closureActor(actors, SOURCE_ACTOR)).toBe(first)
  expect(() => closureActor([first], OTHER_ACTOR)).toThrow('dwelling actor')
})

test('preserves the original CFG conversion of whitespace, duplicates and extra fields', () => {
  const fields = dwellingFields('Cost=1\r\n Cost = 2 \nHealth=1=2\nMissing')

  expect(fields).toEqual({ Cost: 2, Health: 1, Missing: Number.NaN })
})

test('reads the closure report and refuses a malformed actor list', () => {
  const output = mkdtempSync(join(tmpdir(), 'dwelling-report-'))
  const file = join(output, 'dwelling-closure-review.json')
  const review = {
    activated: false,
    activationReady: false,
    candidateIds: [SOURCE_ACTOR],
    actors: [],
    assets: [],
  }

  try {
    writeFileSync(file, JSON.stringify(review))

    expect(readClosureFile(output, 'dwellingClosure')).toEqual(review)

    writeFileSync(file, JSON.stringify({ ...review, actors: [{}] }))

    expect(() => readClosureFile(output, 'dwellingClosure')).toThrow(
      'Invalid test fixture',
    )
  } finally {
    rmSync(output, { recursive: true, force: true })
  }
})
