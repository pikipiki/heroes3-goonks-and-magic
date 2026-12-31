import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const BEFORE = 'function read(entry) { return entry.name }'

test.each([
  "if (entry === undefined) { throw new Error('Missing fixture') }",
  "if (entry === null || typeof entry !== 'object') { throw new Error('Invalid entry') }",
  "if (!('name' in entry)) { throw new Error('Missing name') }",
  "if (!(entry instanceof HTMLElement)) { throw new Error('Invalid element') }",
  "if (!(entry instanceof HTMLSelectElement)) { throw new Error('Invalid element') }",
])('recognizes the added narrowing guard %s', (guard) => {
  const candidate = `function read(entry: unknown) { ${guard} return entry.name }`

  expect(guardedMigrationDifference(BEFORE, candidate)).toBeUndefined()
})

test.each([
  "if (entry !== undefined) { throw new Error('Inverted') }",
  "if (!(entry instanceof CustomSelect)) { throw new Error('Invalid element') }",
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

test('allows an expression arrow to gain a block for a narrowing guard', () => {
  const source = 'const lengthOf = (entry) => entry.length'
  const candidate = `
    const lengthOf = (entry: unknown): number => {
      if (typeof entry !== 'string') { throw new Error('Missing fixture name') }
      return entry.length
    }
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
})

test('keeps the existing value returned by an arrow with a guard', () => {
  const source = 'const lengthOf = (entry) => entry.length'
  const candidate = `
    const lengthOf = (entry: unknown): number => {
      if (typeof entry !== 'string') { throw new Error('Missing fixture name') }
      return entry.length + 1
    }
  `

  expect(guardedMigrationDifference(source, candidate)).toBeDefined()
})

test('guards the original first argument of an imported Vitest assertion', () => {
  const source = `
    import { expect } from 'vitest'
    expect(store.get(key).value).toBe(expected)
  `
  const candidate = `
    import { expect } from 'vitest'
    const stored = store.get(key)
    if (stored === undefined) { throw new Error('Missing fixture') }
    expect(stored.value).toBe(expected)
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
})

test('allows checking the first value spread inside a Vitest expectation', () => {
  const source = `
    import { expect } from 'vitest'
    expect([...reports[index].entries.keys()]).toEqual(expected)
  `
  const candidate = `
    import { expect } from 'vitest'
    const report = reports[index]
    if (report === undefined) { throw new Error('Missing fixture report') }
    expect([...report.entries.keys()]).toEqual(expected)
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
})

test('keeps guarding the first argument when another assertion uses expect.any', () => {
  const source = `
    import { expect } from 'vitest'
    expect(readRow()[3]).toBe(expected)
    expect(pointer).toHaveBeenCalledWith(expect.any(Number))
  `
  const candidate = `
    import { expect } from 'vitest'
    const result = readRow()
    if (result === undefined) { throw new Error('Missing fixture row') }
    expect(result[3]).toBe(expected)
    expect(pointer).toHaveBeenCalledWith(expect.any(Number))
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
})

test('rejects moving a guarded value ahead of an earlier array element', () => {
  const source = `
    import { expect } from 'vitest'
    expect([next(), ...reports[index].entries.keys()]).toEqual(expected)
  `
  const candidate = `
    import { expect } from 'vitest'
    const report = reports[index]
    if (report === undefined) { throw new Error('Missing fixture report') }
    expect([next(), ...report.entries.keys()]).toEqual(expected)
  `

  expect(guardedMigrationDifference(source, candidate)).toBeDefined()
})

test('keeps the first argument of an imported Node assertion', () => {
  const source = `
    import assert from 'node:assert/strict'
    assert.equal(report.rows[0].quantity, 1)
  `
  const candidate = `
    import assert from 'node:assert/strict'
    const rowValue = report.rows[0]
    if (rowValue === undefined) { throw new Error('Missing fixture row') }
    assert.equal(rowValue.quantity, 1)
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
})

test('rejects moving an argument across a locally defined Node assertion receiver', () => {
  const source = `
    import assert from 'node:assert/strict'
    function check(assert) { assert.equal(report.rows[0].quantity, 1) }
  `
  const candidate = `
    import assert from 'node:assert/strict'
    function check(assert) {
      const rowValue = report.rows[0]
      if (rowValue === undefined) { throw new Error('Missing fixture row') }
      assert.equal(rowValue.quantity, 1)
    }
  `

  expect(guardedMigrationDifference(source, candidate)).toBeDefined()
})

test('rejects moving a guarded value across a shadowed assertion binding', () => {
  const source = `
    import { expect } from 'vitest'
    function check(expect) { expect(store.get(key).value).toBe(expected) }
  `
  const candidate = `
    import { expect } from 'vitest'
    function check(expect) {
      const stored = store.get(key)
      if (stored === undefined) { throw new Error('Missing fixture') }
      expect(stored.value).toBe(expected)
    }
  `

  expect(guardedMigrationDifference(source, candidate)).toBeDefined()
})

const REQUIRED_GUARD_SOURCE = 'remove(paths.pop(), options)'
const REQUIRED_GUARD_OFFER = `
  import { required } from '../../src/browser/required-value.mts'
  remove(required(paths.pop(), 'temporary path'), options)
`
const QUALITY_GUARD_TARGET = 'tests/quality/paths.test.mts'

test('allows an in-place checked value from the shared test guard', () => {
  expect(
    guardedMigrationDifference(
      REQUIRED_GUARD_SOURCE,
      REQUIRED_GUARD_OFFER,
      QUALITY_GUARD_TARGET,
    ),
  ).toBeUndefined()
})

test('allows an in-place checked value with a distinct local binding', () => {
  const source = `
    const required = ['result']
    remove(paths.pop(), required)
  `
  const candidate = `
    import { required as requiredValue } from '../../src/browser/required-value.mts'
    const required = ['result']
    remove(requiredValue(paths.pop(), 'temporary path'), required)
  `

  expect(
    guardedMigrationDifference(source, candidate, QUALITY_GUARD_TARGET),
  ).toBeUndefined()
})

test('rejects an alias whose original binding could be shadowed', () => {
  const source = 'function remove(requiredValue) { cleanup(paths.pop()) }'
  const candidate = `
    import { required as requiredValue } from '../../src/browser/required-value.mts'
    function remove(requiredValue) { cleanup(requiredValue(paths.pop(), 'path')) }
  `

  expect(
    guardedMigrationDifference(source, candidate, QUALITY_GUARD_TARGET),
  ).toBeDefined()
})

test('allows a shared guard within a checked first value', () => {
  const source = `
    function selected() { return notices.at(-1).value }
  `
  const candidate = `
    import { required } from '../../src/browser/required-value.mts'
    function selected(): boolean {
      const result: unknown = required(notices.at(-1), 'notice').value
      if (typeof result !== 'boolean') { throw new Error('Expected notice state') }
      return result
    }
  `

  expect(
    guardedMigrationDifference(source, candidate, QUALITY_GUARD_TARGET),
  ).toBeUndefined()
})

test('rejects moving an unapproved guard import into the original path', () => {
  expect(
    guardedMigrationDifference(
      REQUIRED_GUARD_SOURCE,
      REQUIRED_GUARD_OFFER,
      'scripts/paths.mts',
    ),
  ).toBeDefined()
})

test('rejects running the shared guard inside an assertion', () => {
  const source = 'expect(paths.pop()).toBe(expected)'
  const candidate = `
    import { required } from '../../src/browser/required-value.mts'
    expect(required(paths.pop(), 'temporary path')).toBe(expected)
  `

  expect(
    guardedMigrationDifference(source, candidate, QUALITY_GUARD_TARGET),
  ).toBeDefined()
})

test('allows keeping a new guard inside an existing conditional branch', () => {
  const source = 'if (cached) expect(report.results[0].pixels).toBe(5)'
  const candidate = `
    if (cached) {
      if (report.results[0] === undefined) { throw new Error('Missing fixture') }
      expect(report.results[0].pixels).toBe(5)
    }
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
})

test('recognizes the Vitest mock guard without accepting a shadowed method', () => {
  const source = `
    import { vi } from 'vitest'
    draw.mockClear()
  `
  const candidate = `
    import { vi } from 'vitest'
    if (!vi.isMockFunction(draw)) { throw new Error('Expected drawing mock') }
    draw.mockClear()
  `

  expect(guardedMigrationDifference(source, candidate)).toBeUndefined()
  expect(
    guardedMigrationDifference(
      source.replace("from 'vitest'", "from './fixture.mts'"),
      candidate.replace("from 'vitest'", "from './fixture.mts'"),
    ),
  ).toBeDefined()
})
