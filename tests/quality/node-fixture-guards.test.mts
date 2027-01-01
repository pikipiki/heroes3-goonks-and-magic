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

const READ_JSON =
  "import fs from 'node:fs'; const read = path => JSON.parse(fs.readFileSync(path, 'utf8')); "
const READ_INPUT = "read('roster.json')"
const READ_ORIGINAL = READ_JSON + BEFORE.replace(INPUT, READ_INPUT)
const READ_CHECKED = READ_JSON + VALID.replace(INPUT, READ_INPUT)

it('accepts a direct local JSON reader without changing its argument', () => {
  const changed = READ_CHECKED.replace('roster.json', 'changed.json')

  expect(
    guardedMigrationDifference(READ_ORIGINAL, READ_CHECKED, TARGET),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(READ_ORIGINAL, changed, TARGET),
  ).toBeDefined()
})

it.each([
  READ_JSON.replace('node:fs', 'other'),
  READ_JSON.replace('const read', 'let read'),
  READ_JSON.replace('JSON.parse', 'JSON.parse?.'),
  READ_JSON.replace('fs.readFileSync', 'fs.readFileSync?.'),
  READ_JSON.replace('JSON.parse', 'other.parse'),
  READ_JSON.replace('path =>', 'async path =>'),
  READ_JSON.replace('path =>', '(path = fallback()) =>'),
  READ_JSON.replace('path,', 'change(path),'),
  READ_JSON.replace('utf8', 'hex'),
  READ_JSON + 'function shadow(read) { return read(1) } ',
  READ_JSON + 'function shadow(fs) { return fs } ',
  READ_JSON + 'function shadow(JSON) { return JSON } ',
])('rejects a shadowed or nonstandard reader in %s', (reader) => {
  const prior = READ_ORIGINAL.replace(READ_JSON, reader)
  const proposed = READ_CHECKED.replace(READ_JSON, reader)

  expect(guardedMigrationDifference(prior, proposed, TARGET)).toBeDefined()
})

it('rejects missing graphics and empty sprite sequences', () => {
  expect(() => requireFixture({ hero: {} }, 'goonkGraphics')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture({ sequences: [] }, 'animationFrames')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture({ maxArms: 2 }, 'anatomyPolicy')).toThrow(
    'Invalid test fixture',
  )
})

const COMPILER =
  "import {compileErm} from '../scripts/era-bridge/campaigns/parser.mjs'; "
const PROGRAM = "compileErm('ZVSE2')"
const ORIGINAL_PROGRAM = COMPILER + BEFORE.replace(INPUT, PROGRAM)
const GUARDED_PROGRAM =
  COMPILER +
  VALID.replace(INPUT, PROGRAM).replace("'roster'", "'localArrayProgram'")

it('checks the program returned by the imported campaign parser', () => {
  expect(
    guardedMigrationDifference(ORIGINAL_PROGRAM, GUARDED_PROGRAM, TARGET),
  ).toBeUndefined()
  expect(() => requireFixture({ blocks: [] }, 'localArrayProgram')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture({ reports: {} }, 'localArrayProof')).toThrow(
    'Invalid test fixture',
  )
})

it.each([
  GUARDED_PROGRAM.replace('ZVSE2', 'ZVSE'),
  GUARDED_PROGRAM.replace('assert.equal', 'assert.notEqual'),
  GUARDED_PROGRAM.replace('creatures.count, 1', 'creatures.count, 0'),
])('rejects a changed campaign or assertion in %s', (candidate) => {
  expect(
    guardedMigrationDifference(ORIGINAL_PROGRAM, candidate, TARGET),
  ).toBeDefined()
})

it.each([
  COMPILER.replace('parser.mjs', 'other.mjs'),
  COMPILER.replace('{compileErm}', '{other as compileErm}'),
  COMPILER + 'function shadow(compileErm){return compileErm()} ',
])('rejects a substituted campaign compiler in %s', (header) => {
  const prior = ORIGINAL_PROGRAM.replace(COMPILER, header)
  const candidate = GUARDED_PROGRAM.replace(COMPILER, header)

  expect(guardedMigrationDifference(prior, candidate, TARGET)).toBeDefined()
})

const IDENTITY_IMPORT =
  "const {compileAdvancedClassIdentity}=await import('../scripts/era-bridge/gameplay/advanced-class-identity.mjs'); "
const IDENTITY_CALL = 'compileAdvancedClassIdentity(bytes)'
const IDENTITY_BEFORE =
  'async function run(){' +
  IDENTITY_IMPORT +
  BEFORE.replace(INPUT, IDENTITY_CALL) +
  '}'
const IDENTITY_AFTER =
  IMPORT +
  IDENTITY_BEFORE.replace(
    IDENTITY_CALL,
    "requireFixture(compileAdvancedClassIdentity(bytes),'identityProgram')",
  )

it('checks the class compiler result without changing its input', () => {
  const changed = IDENTITY_AFTER.replace('(bytes)', '(changed)')

  expect(
    guardedMigrationDifference(IDENTITY_BEFORE, IDENTITY_AFTER, TARGET),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(IDENTITY_BEFORE, changed, TARGET),
  ).toBeDefined()
})

it.each([
  IDENTITY_IMPORT.replace('identity.mjs', 'alias.mjs'),
  IDENTITY_IMPORT.replace('{compile', '{other:compile'),
  IDENTITY_IMPORT.replace('const', 'let'),
  IDENTITY_IMPORT.replace('await import', 'await substitute'),
  IDENTITY_IMPORT +
    'function shadow(compileAdvancedClassIdentity){return compileAdvancedClassIdentity(bytes)} ',
])('rejects a replaced or shadowed class compiler in %s', (header) => {
  const prior = IDENTITY_BEFORE.replace(IDENTITY_IMPORT, header)
  const proposed = IDENTITY_AFTER.replace(IDENTITY_IMPORT, header)

  expect(guardedMigrationDifference(prior, proposed, TARGET)).toBeDefined()
})

it('requires a final conditional command in the class program', () => {
  const selectors = [{ space: 'x', index: { number: 1 } }]
  const operations = [{ args: [{ number: 1 }] }]
  const command = { selectors, operations }
  const commands = [command, command, command]
  const program = { initializers: [], blocks: [{ commands }] }

  expect(() => requireFixture(program, 'identityProgram')).toThrow(
    'Invalid test fixture',
  )
})

it('validates the native learning inputs before generating the C++ cases', () => {
  const vector = { level: 1, learning: 0, specialist: false, powerBits: 1 }
  const fixture = { vectors: [vector] }
  const invalid = { vectors: [{ ...vector, powerBits: -1 }] }
  const badFlag = { vectors: [{ ...vector, specialist: 'false' }] }

  expect(requireFixture(fixture, 'learningPower')).toBe(fixture)
  expect(() => requireFixture(invalid, 'learningPower')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture(badFlag, 'learningPower')).toThrow(
    'Invalid test fixture',
  )
})

it('requires a direct call to the original string receiver fixture', () => {
  const target = 'tests/era-campaign-string-receivers.test.mts'
  const header =
    "import {stringReceiversFixture} from '../work/browser-tests/wog-era3-string-receivers-cases.mjs';"
  const source = header + 'const program=stringReceiversFixture()'
  const checked =
    IMPORT +
    header +
    "const program=requireFixture(stringReceiversFixture(),'receiverProgram')"

  expect(guardedMigrationDifference(source, checked, target)).toBeUndefined()
  expect(guardedMigrationDifference(source, checked, TARGET)).toBeDefined()
  expect(
    guardedMigrationDifference(
      source.replace('cases', 'fake'),
      checked.replace('cases', 'fake'),
      target,
    ),
  ).toBeDefined()
  expect(
    guardedMigrationDifference(
      source,
      checked.replace('Fixture()', 'Fixture(1)'),
      target,
    ),
  ).toBeDefined()
})
