import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { requireFixture } from './node-fixture.mts'

import type { NodeFixtureJson } from './node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const TARGET = 'tests/adibou.test.mts'
const ROSTER_PATH = new URL(
  '../../mod/goonk/Content/config/creatures.json',
  import.meta.url,
)
const INPUT = "JSON.parse(fs.readFileSync('roster.json'))"
const BEFORE =
  'const creatures = ' + INPUT + '; assert.equal(creatures.count, 1)'
const IMPORT = "import { requireFixture } from './quality/node-fixture.mts'; "
const VALUE = 'requireFixture(' + INPUT + ", 'roster')"
const VALID = IMPORT + BEFORE.replace(INPUT, VALUE)

it('keeps the original object and every property after checking its shape', () => {
  const bytes = readFileSync(ROSTER_PATH)
  const original = JSON.parse(bytes)
  const snapshot = structuredClone(original)

  const checked = requireFixture(original, 'roster')

  expect(checked).toBe(original)
  expect(checked).toEqual(snapshot)
  expect(checked).toEqual(JSON.parse(bytes.toString('utf8')))
})

it.each([null, [], {}, { adibou: { abilities: {}, description: 'text' } }])(
  'rejects missing creature fields in %j',
  (input) => {
    expect(() => requireFixture(input, 'roster')).toThrow(
      'Invalid test fixture',
    )
  },
)

it('only recognizes the test guard at a root Node test boundary', () => {
  expect(guardedMigrationDifference(BEFORE, VALID, TARGET)).toBeUndefined()
  expect(
    guardedMigrationDifference(BEFORE, VALID, 'src/browser/boot.mts'),
  ).toBeDefined()
})

it.each([
  VALID.replace('roster.json', 'other.json'),
  VALID.replace("roster.json')", "roster.json', 'utf8')"),
  VALID.replace('creatures.count, 1', 'creatures.count, 0'),
  VALID.replace('assert.equal', 'assert.notEqual'),
  VALID.replace('assert.equal', 'test.skip'),
  VALID.replace('; assert.equal(creatures.count, 1)', ''),
  VALID.replace('./quality/node-fixture.mts', './other.mts'),
  VALID.replace('{ requireFixture }', '{ requireFixture, unchecked }'),
  VALID.replace(", 'roster')", ', label())'),
  VALID.replace('JSON.parse', 'custom.parse'),
  VALID.replace('requireFixture(', 'requireFixture?.('),
  VALID + '; runSideEffect()',
  VALID + '; const alias=requireFixture',
  VALID + '; function shadow(requireFixture) {}',
])('rejects a changed statement or untrusted guard in %s', (candidate) => {
  expect(guardedMigrationDifference(BEFORE, candidate, TARGET)).toBeDefined()
})

it('does not allow a guard to change an assertion argument', () => {
  const assertion = 'assert.deepEqual(' + INPUT + ', expected)'
  const altered = IMPORT + assertion.replace(INPUT, VALUE)

  expect(guardedMigrationDifference(assertion, altered, TARGET)).toBeDefined()
})

it('does not strip wrappers around other calls', () => {
  const source = BEFORE.replace(INPUT, 'read()')
  const altered = VALID.replace(INPUT, 'read()')

  expect(guardedMigrationDifference(source, altered, TARGET)).toBeDefined()
})

it('accepts a translation dictionary without changing the parsed object', () => {
  const phrases = { spell: 'Magic Arrow' }

  expect(requireFixture(phrases, 'phrases')).toBe(phrases)
  expect(() => requireFixture({ spell: 42 }, 'phrases')).toThrow(
    'Invalid test fixture',
  )
})

it('requires the local fixture module when replaying a Vitest suite', () => {
  const target = 'tests/quality/spell-names.dom.test.mts'
  const local = VALID.replace(
    './quality/node-fixture.mts',
    './node-fixture.mts',
  )
  const changed = local.replace('assert.equal', 'assert.notEqual')

  expect(guardedMigrationDifference(BEFORE, local, target)).toBeUndefined()
  expect(guardedMigrationDifference(BEFORE, VALID, target)).toBeDefined()
  expect(guardedMigrationDifference(BEFORE, changed, target)).toBeDefined()
  expect(guardedMigrationDifference(BEFORE, local, TARGET)).toBeDefined()
})

it('retains the collector and rejects values that cannot be called', () => {
  const collector: () => void = () => {}

  expect(requireFixture(collector, 'garbageCollector')).toBe(collector)
  expect(() => requireFixture({}, 'garbageCollector')).toThrow(
    'Invalid test fixture',
  )
})

it('only checks the collector from the original Node VM call', () => {
  const target = 'tests/quality/download-fetch-memory.test.mts'
  const source = `import { runInNewContext } from 'node:vm'
    const collect = runInNewContext('gc')
    collect()
  `
  const checked = `import { requireFixture } from './node-fixture.mts'
    import { runInNewContext } from 'node:vm'
    const collect = requireFixture(runInNewContext('gc'), 'garbageCollector')
    collect()
  `
  const otherSource = source.replace('node:vm', './custom.mts')
  const otherImport = checked.replace('node:vm', './custom.mts')
  const otherInput = source.replace("'gc'", "'other'")
  const otherCheck = checked.replace("'gc'", "'other'")

  expect(guardedMigrationDifference(source, checked, target)).toBeUndefined()
  expect(
    guardedMigrationDifference(otherSource, otherImport, target),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(otherInput, otherCheck, target),
  ).toBeDefined()
})

it('requires a direct terrain parser import and identical input', () => {
  const header =
    "import { parseJsonc } from '../scripts/era-bridge/artifacts/importer.mjs'; "
  const original = header + 'const names = Object.keys(parseJsonc(text))'
  const converted =
    IMPORT +
    header +
    "const names = Object.keys(requireFixture(parseJsonc(text), 'terrainCatalogue'))"
  const otherInput = converted.replace('parseJsonc(text)', 'parseJsonc(other)')
  const replaced = header.replace('importer.mjs', 'unknown.mjs')
  const otherSource = original.replace(header, replaced)
  const otherTarget = converted.replace(header, replaced)

  expect(
    guardedMigrationDifference(original, converted, TARGET),
  ).toBeUndefined()
  expect(guardedMigrationDifference(original, otherInput, TARGET)).toBeDefined()
  expect(
    guardedMigrationDifference(otherSource, otherTarget, TARGET),
  ).toBeDefined()
})
