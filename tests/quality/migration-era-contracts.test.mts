import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { requireFixture } from './node-fixture.mts'
import * as soundArchive from '../fixtures/era-gameplay/bank-sounds.mts'

test('keeps all service commands and class thresholds in the original sequence', () => {
  const target = 'tests/era-modern-associative.test.mts'
  const original = readFileSync(
    new URL('./fixtures/original-modern-associative.txt', import.meta.url),
    'utf8',
  )
  const candidate = readFileSync(
    new URL('../era-modern-associative.test.mts', import.meta.url),
    'utf8',
  )
  const wrongLevel = candidate.replace('10, 20, 35, 58', '10, 20, 35, 57')
  const missing = candidate.replace('checkServiceProgram()', '')
  const changed = original.replace('ACM_level', 'ACM_next')

  expect(wrongLevel).not.toBe(candidate)
  expect(missing).not.toBe(candidate)
  expect(
    guardedMigrationDifference(original, candidate, target),
  ).toBeUndefined()
  expect(guardedMigrationDifference(original, wrongLevel, target)).toBeDefined()
  expect(guardedMigrationDifference(original, missing, target)).toBeDefined()
  expect(guardedMigrationDifference(changed, candidate, target)).toBeDefined()
})

test('keeps archive validation, error codes, original bytes and asset checks', () => {
  const target = 'tests/era-bank-sound-assets.test.mts'
  const original = readFileSync(
    new URL('./fixtures/original-bank-sound-assets.txt', import.meta.url),
    'utf8',
  )
  const candidate = readFileSync(
    new URL('../era-bank-sound-assets.test.mts', import.meta.url),
    'utf8',
  )
  const mutated = candidate.replace(
    'INVALID_SOUND_ENTRY',
    'INVALID_SOUND_ARCHIVE',
  )
  const removed = candidate.replace('assert.deepEqual(bytes, source.bytes)', '')
  const changed = original.replace('CEMETRY.wav', 'UNKNOWN.wav')

  expect(removed).not.toBe(candidate)
  expect(mutated).not.toBe(candidate)
  expect(
    guardedMigrationDifference(original, candidate, target),
  ).toBeUndefined()
  expect(guardedMigrationDifference(original, mutated, target)).toBeDefined()
  expect(guardedMigrationDifference(original, removed, target)).toBeDefined()
  expect(guardedMigrationDifference(changed, candidate, target)).toBeDefined()
})

test('requires both exports of the sound reader without replacing them', () => {
  const validated = requireFixture(soundArchive, 'soundModule')
  const missingResolver = {
    readEraSoundArchive: soundArchive.readEraSoundArchive,
  }
  const invalidReader = { ...soundArchive, readEraSoundArchive: null }

  expect(validated).toBe(soundArchive)
  expect(() => requireFixture(missingResolver, 'soundModule')).toThrow(
    'Invalid test fixture: soundModule',
  )
  expect(() => requireFixture(invalidReader, 'soundModule')).toThrow(
    'Invalid test fixture: soundModule',
  )
})
