import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const BEFORE = 'function read(entry) { return entry.name }'

test.each([
  "if (entry === undefined) { throw new Error('Missing fixture') }",
  "if (entry === null || typeof entry !== 'object') { throw new Error('Invalid entry') }",
  "if (!('name' in entry)) { throw new Error('Missing name') }",
  "if (!(entry instanceof HTMLElement)) { throw new Error('Invalid element') }",
])('recognizes the added narrowing guard %s', (guard) => {
  const candidate = `function read(entry: unknown) { ${guard} return entry.name }`

  expect(guardedMigrationDifference(BEFORE, candidate)).toBeUndefined()
})

test.each([
  "if (entry !== undefined) { throw new Error('Inverted') }",
  "if (readEntry() === undefined) { throw new Error('Calls a function') }",
  "if (entry === undefined) { return 'fallback' }",
  "if (entry === undefined) { record(); throw new Error('Side effect') }",
])('rejects a guard that can alter the original behavior %s', (guard) => {
  const candidate = `function read(entry: unknown) { ${guard} return entry.name }`

  expect(guardedMigrationDifference(BEFORE, candidate)).toBeDefined()
})

test('preserves checks already present in the original code', () => {
  const guard =
    "if (entry === undefined) { throw new Error('Missing fixture') }"
  const original = `function read(entry) { ${guard} return entry.name }`

  expect(guardedMigrationDifference(original, BEFORE)).toBeDefined()
  expect(
    guardedMigrationDifference(original, original.replace('name', 'code')),
  ).toBeDefined()
})

test('does not let a guard replace the error exercised by an assertion', () => {
  const original = "expect(() => { read(entry) }).toThrow('Missing fixture')"
  const candidate =
    "expect(() => { if (entry === undefined) { throw new Error('Missing fixture') } read(entry) }).toThrow('Missing fixture')"

  expect(guardedMigrationDifference(original, candidate)).toBeDefined()
})

test('allows a new local to guard a value without evaluating it twice', () => {
  const source = 'function read() { return store.get(key).value }'
  const candidate = `
    function read() {
      const stored = store.get(key)
      if (stored === undefined) { throw new Error('Missing fixture') }
      return stored.value
    }
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
})

test('rejects introducing a local that reorders an existing observation', () => {
  const source = 'function read() { return verify(record(), store.get(key)) }'
  const candidate = `
    function read() {
      const stored = store.get(key)
      if (stored === undefined) { throw new Error('Missing fixture') }
      return verify(record(), stored)
    }
  `

  expect(guardedMigrationDifference(source, candidate)).toBeDefined()
})

test('rejects extracting a method and losing its receiver', () => {
  const source = 'service.method()'
  const candidate = `
    const method = service.method
    if (method === undefined) { throw new Error('Missing fixture') }
    method()
  `

  expect(guardedMigrationDifference(source, candidate)).toBeDefined()
})
