import { expect, test } from 'vitest'

import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

test('keeps a guarded fixed string key at its original property read', () => {
  const declaration = "const base = '/unused'; const root = '/fixture'"
  const original = `function inspect() {
    ${declaration}
    return { previous: next(), parent: entries[root + '/Saves'].isDir }
  }`
  const candidate = `function inspect() {
    ${declaration}
    const parentKey = root + '/Saves'
    if (entries[parentKey] === undefined) { throw new Error('Missing fixture parent') }
    return { previous: next(), parent: entries[parentKey].isDir }
  }`

  expect(guardedMigrationDifference(original, candidate)).toBeUndefined()
})

test.each([
  ['const root = readRoot()', "root + '/Saves'"],
  ["let root = '/fixture'", "root + '/Saves'"],
  ["const root = '/fixture'", 'root + suffix'],
  ["const root = '/fixture'", 'root.length + 2'],
  ["const root = '/fixture'", "'/Saves' + root"],
  ["const root = '/fixture'", "'/literal' + '/Saves'"],
  ["const root = '/fixture'", 'root.length - 2'],
])('rejects moving an unproven key for %s and %s', (declaration, indexKey) => {
  const original = `function inspect() {
    ${declaration}
    return { previous: next(), parent: entries[${indexKey}].isDir }
  }`
  const candidate = `function inspect() {
    ${declaration}
    const parentKey = ${indexKey}
    if (entries[parentKey] === undefined) { throw new Error('Missing fixture parent') }
    return { previous: next(), parent: entries[parentKey].isDir }
  }`

  expect(guardedMigrationDifference(original, candidate)).toBeDefined()
})

test('rejects substituting a guarded key inside a nested scope', () => {
  const original = `function inspect() {
    const root = '/fixture'
    return { inspect: (root) => entries[root + '/Saves'].isDir }
  }`
  const candidate = `function inspect() {
    const root = '/fixture'
    const parentKey = root + '/Saves'
    if (entries[parentKey] === undefined) { throw new Error('Missing fixture parent') }
    return { inspect: (root) => entries[parentKey].isDir }
  }`

  expect(guardedMigrationDifference(original, candidate)).toBeDefined()
})

test('rejects moving an unproven index into a returned array', () => {
  const original = `function inspect() {
    const root = '/fixture'
    return [next(), entries[root + '/Saves']]
  }`
  const candidate = `function inspect() {
    const root = '/fixture'
    const parentKey = root + '/Saves'
    if (entries[parentKey] === undefined) { throw new Error('Missing fixture parent') }
    return [next(), entries[parentKey]]
  }`

  expect(guardedMigrationDifference(original, candidate)).toBeDefined()
})

test('keeps an awaited value in the first argument of the original assertion', () => {
  const original = `
    import { expect } from 'vitest'
    async function check() { expect((await result).message).toBe(expected) }
  `
  const candidate = `
    import { expect } from 'vitest'
    async function check() {
      const observed = await result
      if (!(observed instanceof Error)) { throw new Error('Expected an error') }
      expect(observed.message).toBe(expected)
    }
  `

  expect(guardedMigrationDifference(original, candidate)).toBeUndefined()
})

test('rejects moving an awaited value past an earlier call', () => {
  const original = `
    import { expect } from 'vitest'
    async function check() { expect([next(), (await result).message]).toEqual(expected) }
  `
  const candidate = `
    import { expect } from 'vitest'
    async function check() {
      const observed = await result
      if (!(observed instanceof Error)) { throw new Error('Expected an error') }
      expect([next(), observed.message]).toEqual(expected)
    }
  `

  expect(guardedMigrationDifference(original, candidate)).toBeDefined()
})

test('keeps the original assertion as the only action of a guarded loop', () => {
  const original = `
    import { expect } from 'vitest'
    for (const value of values) expect(lookup(value)).toBe(value)
  `
  const candidate = `
    import { expect } from 'vitest'
    for (const value of values) {
      if (typeof value !== 'string') { throw new Error('Missing fixture name') }
      expect(lookup(value)).toBe(value)
    }
  `

  expect(guardedMigrationDifference(original, candidate)).toBeUndefined()
  expect(
    guardedMigrationDifference(
      original,
      candidate.replace(
        'expect(lookup(value))',
        'touch(value); expect(lookup(value))',
      ),
    ),
  ).toBeDefined()
})

test('restores a direct awaited first argument without changing the assertion', () => {
  const original = `
    import assert from 'node:assert/strict'
    async function check() { assert.match(await readText(), /ready/) }
  `
  const candidate = `
    import assert from 'node:assert/strict'
    async function check() {
      const summary = await readText()
      if (summary === null) { throw new Error('Missing summary') }
      assert.match(summary, /ready/)
    }
  `

  expect(guardedMigrationDifference(original, candidate)).toBeUndefined()
  expect(
    guardedMigrationDifference(
      original,
      candidate.replace('/ready/', '/other/'),
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      original,
      candidate.replace('await readText()', 'readText()'),
    ),
  ).toBeDefined()
})

test('keeps the awaited receiver inside a direct Node assertion', () => {
  const original = `
    import assert from 'node:assert/strict'
    async function check() { assert((await readText()).includes('ready')) }
  `
  const candidate = `
    import assert from 'node:assert/strict'
    async function check() {
      const label = await readText()
      if (label === null) { throw new Error('Missing label') }
      assert(label.includes('ready'))
    }
  `

  expect(guardedMigrationDifference(original, candidate)).toBeUndefined()
  expect(
    guardedMigrationDifference(
      original,
      candidate.replace('includes', 'startsWith'),
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      original.replace('node:assert/strict', './other'),
      candidate.replace('node:assert/strict', './other'),
    ),
  ).toBeDefined()
})

test.each([
  ["const root = '/files'", '', true],
  ["init(); const other = '/files'; const root = '/files'", 'read();', true],
  ['const {root} = configuration', '', false],
  ["const root = '/files'", 'function root() {}', false],
  ["let root = '/files'", '', false],
  ['const root = readRoot()', '', false],
  ["const root = '/files'", 'let root = readRoot();', false],
  ["const root = '/files'", 'const {root} = configuration;', false],
])(
  'checks the literal outside a try block with %s and %s',
  (outer, inner, accepted) => {
    const start = `function inspect() { ${outer}; try { ${inner} const entries = readEntries()`
    const ending = '} finally { close() } }'
    const original = `${start}; return { size: entries[root + '/save'].length } ${ending}`
    const candidate = `${start}; const key = root + '/save'
    if (entries[key] === undefined) { throw new Error('Missing save') }
    return { size: entries[key].length } ${ending}`
    const difference = guardedMigrationDifference(original, candidate)

    expect(difference === undefined).toBe(accepted)
  },
)

test.each([
  ["function inspect() { const root = '/files'; {", '} }'],
  [
    "function inspect() { const root = '/files'; if (enabled) try {",
    '} finally { close() } }',
  ],
])(
  'rejects a fixed key without a direct enclosing block in %s',
  (opening, closing) => {
    const original = `${opening} return { size: entries[root + '/save'].length } ${closing}`
    const candidate = `${opening} const key = root + '/save'
    if (entries[key] === undefined) { throw new Error('Missing save') }
    return { size: entries[key].length } ${closing}`

    expect(guardedMigrationDifference(original, candidate)).toBeDefined()
  },
)

const BUFFER_SETUP = 'const bytes = Buffer.from(input)'
const BYTE_INDEX = 'bytes.length - 8'
const CHANGE_BYTE = 'bytes[INDEX] ^= 1'

test.each([
  [BUFFER_SETUP, BYTE_INDEX, CHANGE_BYTE, true],
  [BUFFER_SETUP, 'other.length - 8', CHANGE_BYTE, false],
  [BUFFER_SETUP, 'bytes.length - shift()', CHANGE_BYTE, false],
  [BUFFER_SETUP, 'bytes.length + 8', CHANGE_BYTE, false],
  [BUFFER_SETUP, 'offset - 8', CHANGE_BYTE, false],
  [BUFFER_SETUP, BYTE_INDEX, 'bytes[INDEX] += 1', false],
  [BUFFER_SETUP, BYTE_INDEX, 'other ^= bytes[INDEX]', false],
  [BUFFER_SETUP, BYTE_INDEX, 'modify(bytes[INDEX] ^= 1)', false],
  [BUFFER_SETUP, BYTE_INDEX, 'object.bytes[INDEX] ^= 1', false],
  [BUFFER_SETUP, BYTE_INDEX, 'other[INDEX] ^= 1', false],
  ['let bytes = Buffer.from(input)', BYTE_INDEX, CHANGE_BYTE, false],
  ['const {bytes} = input', BYTE_INDEX, CHANGE_BYTE, false],
  ['const bytes = input', BYTE_INDEX, CHANGE_BYTE, false],
  ['const bytes = factory(input)', BYTE_INDEX, CHANGE_BYTE, false],
  ['const bytes = Buffer.from?.(input)', BYTE_INDEX, CHANGE_BYTE, false],
  [
    'const Buffer = mock; const bytes = Buffer.from(input)',
    BYTE_INDEX,
    CHANGE_BYTE,
    false,
  ],
])(
  'validates byte offset after %s with %s in %s',
  (setup, offset, mutation, accepted) => {
    const prior = setup + '; ' + mutation.replace('INDEX', offset)
    const proposed =
      setup +
      '; const position = ' +
      offset +
      "; if (bytes[position] === undefined) { throw new Error('Missing byte') } " +
      mutation.replace('INDEX', 'position')

    expect(guardedMigrationDifference(prior, proposed) === undefined).toBe(
      accepted,
    )
    expect(
      guardedMigrationDifference(prior, proposed.replace(' - 8', ' - 9')),
    ).toBeDefined()
  },
)
