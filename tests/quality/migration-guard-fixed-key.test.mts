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
