import { expect, it } from 'vitest'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { requireFixture } from './node-fixture.mts'

const TARGET = 'tests/era-campaign-skill-levels.test.mts'
const IMPORT = "import { requireFixture } from './quality/node-fixture.mts'; "

it.each([
  [
    'compileAdvancedClassSkillLevels',
    'scripts/era-bridge/gameplay/advanced-class-skill-levels',
    'bytes',
    'skillProgram',
  ],
  [
    'advancedCoreFixture',
    'work/browser-tests/wog-advanced-core-cases',
    '',
    'advancedCore',
  ],
])(
  'checks the original import and arguments for %s',
  (symbol, path, input, schema) => {
    const header = 'import {' + symbol + '} from "../' + path + '.mjs";'
    const call = symbol + '(' + input + ')'
    const original = header + 'const program=' + call
    const candidate =
      IMPORT +
      header +
      'const program=requireFixture(' +
      call +
      ', "' +
      schema +
      '")'
    const changed = candidate.replace(call, symbol + '(other)')
    const alternate = original.replace(path, 'different')
    const rerouted = candidate.replace(path, 'different')

    expect(
      guardedMigrationDifference(original, candidate, TARGET),
    ).toBeUndefined()
    expect(guardedMigrationDifference(original, changed, TARGET)).toBeDefined()
    expect(
      guardedMigrationDifference(alternate, rerouted, TARGET),
    ).toBeDefined()
  },
)

it('requires a skill operation before reading the last argument list', () => {
  const selectors = [{ number: 9405 }]
  const commands = [{ receiver: 'VR', operations: [] }]
  const blocks = [{ selectors }, { selectors, commands }]
  const program = { schemaVersion: 4, initializers: [], blocks }

  expect(() => requireFixture(program, 'skillProgram')).toThrow(
    'Invalid test fixture',
  )
})

it.each([
  [
    'compileAdvancedClassPoints',
    'advancedClassPointsSource,',
    'gameplay/advanced-class-points',
    'pointsProgram',
  ],
  ['mergeNativeInitializers', '', 'campaigns/native-compiler', 'mergedSteps'],
])(
  'requires the named dynamic import for %s',
  (symbol, other, path, schema) => {
    const modulePath = '../scripts/era-bridge/' + path + '.mjs'
    const header =
      'const {' + other + symbol + '}=await import("' + modulePath + '");'
    const call = symbol + '(source)'
    const opening = 'async function run(){'
    const original = header + 'const program=' + call
    const proposed =
      header + 'const program=requireFixture(' + call + ', "' + schema + '")'
    const before = opening + original + '}'
    const after = IMPORT + opening + proposed + '}'
    const swapped = after.replace('(source)', '(changed)')
    const prior = before.replace(modulePath, './fake.mjs')
    const fake = after.replace(modulePath, './fake.mjs')

    expect(
      guardedMigrationDifference(original, IMPORT + proposed, TARGET),
    ).toBeDefined()
    expect(guardedMigrationDifference(before, after, TARGET)).toBeUndefined()
    expect(guardedMigrationDifference(before, swapped, TARGET)).toBeDefined()
    expect(guardedMigrationDifference(prior, fake, TARGET)).toBeDefined()
  },
)

it('requires a numerical destination on each structured jump', () => {
  const operations = [{ code: 'F', args: [{}] }]
  const commands = [{ receiver: '__flow', operations }]
  const blocks = [{ commands }]
  const program = {
    schemaVersion: 2,
    contract: 'script',
    sha256: 'digest',
    blocks,
  }

  expect(() => requireFixture(program, 'structuredProgram')).toThrow(
    'Invalid test fixture',
  )
})

it('keeps tokenization distinct from compilation', () => {
  const header =
    "import {tokenizeErm} from '../scripts/era-bridge/campaigns/parser.mjs';"
  const before = header + 'const tokens=tokenizeErm(source)'
  const after =
    IMPORT +
    header +
    "const tokens=requireFixture(tokenizeErm(source),'scriptTokens')"
  const swapped = after.replace('scriptTokens', 'boundProgram')

  expect(guardedMigrationDifference(before, after, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(before, swapped, TARGET)).toBeDefined()
})

const PORTRAIT_READER =
  "import fs from 'node:fs'; function run(){const read=file=>JSON.parse(fs.readFileSync(new URL('../mod/goonk/'+file,import.meta.url)));"
const MANIFEST_READ = "read('mod.json')"
const ORIGINAL_MANIFEST = PORTRAIT_READER + 'const mod=' + MANIFEST_READ + '}'
const CHECKED_MANIFEST =
  IMPORT +
  PORTRAIT_READER +
  'const mod=requireFixture(' +
  MANIFEST_READ +
  ",'portraitManifest')}"

it('accepts a reader local to the test and a type-only declaration for JSON', () => {
  const declared = 'declare const JSON: NodeFixtureJson;' + CHECKED_MANIFEST

  expect(
    guardedMigrationDifference(ORIGINAL_MANIFEST, declared, TARGET),
  ).toBeUndefined()
})

it.each([
  PORTRAIT_READER.replace('import.meta.url', 'base'),
  PORTRAIT_READER.replace('goonk/', 'elsewhere/'),
  PORTRAIT_READER.replace('run()', 'run(URL)'),
  PORTRAIT_READER.replace('run()', 'run(JSON)'),
  PORTRAIT_READER.replace('run()', 'run(fs)'),
  PORTRAIT_READER.replace('const read', 'let read'),
])('rejects a redirected portrait reader in %s', (reader) => {
  const before = ORIGINAL_MANIFEST.replace(PORTRAIT_READER, reader)
  const after = CHECKED_MANIFEST.replace(PORTRAIT_READER, reader)

  expect(guardedMigrationDifference(before, after, TARGET)).toBeDefined()
})

it('only checks combined translations when assigning into a fresh object', () => {
  const operation = 'Object.assign({},...sources)'
  const original = 'const french=' + operation
  const typed =
    IMPORT +
    'const french=requireFixture(' +
    operation +
    ",'portraitTranslations')"
  const previous = original.replace('{}', 'existing')
  const changed = typed.replace('{}', 'existing')

  expect(guardedMigrationDifference(original, typed, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(previous, changed, TARGET)).toBeDefined()
})

const CONFIG_READER =
  "import fs from 'node:fs'; const read=name=>JSON.parse(fs.readFileSync('mod/goonk/Content/config/'+name+'.json'));"
const TOWER_READ = "read('progression-objects')"
const ORIGINAL_TOWER = CONFIG_READER + 'const tower=' + TOWER_READ
const CHECKED_TOWER =
  IMPORT +
  CONFIG_READER +
  'const tower=requireFixture(' +
  TOWER_READ +
  ",'progressionObjects')"

it('keeps the original progression file and rejects changes to its argument', () => {
  const changed = CHECKED_TOWER.replace('progression-objects', 'different')

  expect(
    guardedMigrationDifference(ORIGINAL_TOWER, CHECKED_TOWER, TARGET),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(ORIGINAL_TOWER, changed, TARGET),
  ).toBeDefined()
})

it.each(['.txt', '../', 'other(name)'])(
  'rejects a substituted configuration path with %s',
  (replacement) => {
    const part = replacement === 'other(name)' ? '+name+' : '.json'
    const value = replacement === 'other(name)' ? '+other(name)+' : replacement
    const prior = ORIGINAL_TOWER.replace(part, value)
    const proposed = CHECKED_TOWER.replace(part, value)

    expect(guardedMigrationDifference(prior, proposed, TARGET)).toBeDefined()
  },
)

it('accepts a repository-relative fixture without changing its file name', () => {
  const original = ORIGINAL_MANIFEST.replace('../mod/goonk/', '../')
  const typed = CHECKED_MANIFEST.replace('../mod/goonk/', '../')
  const changed = typed.replace('mod.json', 'other.json')
  const outer = original.replace('../', '../../')
  const redirected = typed.replace('../', '../../')

  expect(guardedMigrationDifference(original, typed, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(original, changed, TARGET)).toBeDefined()
  expect(guardedMigrationDifference(outer, redirected, TARGET)).toBeDefined()
})

it('accepts a TUM configuration and rejects changes of directory or file', () => {
  const reader = CONFIG_READER.replace('goonk/Content', 'tum-era/content')
  const original = reader + "const chain=read('complete-crystal-chain')"
  const checked =
    IMPORT +
    reader +
    "const chain=requireFixture(read('complete-crystal-chain'),'crystalChain')"
  const redirected = checked.replace('tum-era/content', 'goonk/Content')
  const other = checked.replace(
    'complete-crystal-chain',
    'reviewed-crystal-chain',
  )

  expect(guardedMigrationDifference(original, checked, TARGET)).toBeUndefined()
  expect(guardedMigrationDifference(original, redirected, TARGET)).toBeDefined()
  expect(guardedMigrationDifference(original, other, TARGET)).toBeDefined()
})

it.each(['stringBankProgram', 'stringIndexProgram'])(
  'checks the ERM parser and preserves string commands for %s',
  (schema) => {
    const prefix =
      "import {compileErm} from '../scripts/era-bridge/campaigns/parser.mjs'; "
    const original = prefix + "const program = compileErm('ZVSE2')"
    const typed =
      IMPORT +
      prefix +
      "const program = requireFixture(compileErm('ZVSE2'),'" +
      schema +
      "')"
    const changed = typed.replace('ZVSE2', 'ZVSE')
    const target = 'tests/era-campaign-string-locals.test.mts'

    expect(guardedMigrationDifference(original, typed, target)).toBeUndefined()
    expect(guardedMigrationDifference(original, changed, target)).toBeDefined()
    expect(
      guardedMigrationDifference(
        original.replace('parser.mjs', 'other.mjs'),
        typed.replace('parser.mjs', 'other.mjs'),
        target,
      ),
    ).toBeDefined()
  },
)

it('validates both selectors and the final string operation before narrowing', () => {
  const write = { selectors: [{ index: { number: -1 } }] }
  const message = { operations: [{ args: [{ text: 'local' }] }] }
  const indexed = { selectors: [{ space: 'z', index: { space: 'y' } }] }
  const prefix = {
    operations: [{ args: [{ number: -1 }] }, { code: '+' }, { args: [] }],
  }
  const bank = {
    schemaVersion: 1,
    stringLocals: 'local',
    blocks: [{ commands: [write, write, message] }],
  }
  const valid = { blocks: [{ commands: [prefix, indexed, message] }] }
  const missing = { blocks: [{ commands: [prefix, indexed] }] }

  expect(requireFixture(bank, 'stringBankProgram')).toBe(bank)
  expect(requireFixture(valid, 'stringIndexProgram')).toBe(valid)
  expect(() => requireFixture(missing, 'stringIndexProgram')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture(bank, 'stringIndexProgram')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture(valid, 'stringBankProgram')).toThrow(
    'Invalid test fixture',
  )
  expect(() => requireFixture({}, 'rangeProof')).toThrow('Invalid test fixture')
  expect(() => requireFixture({}, 'stringLocalProof')).toThrow(
    'Invalid test fixture',
  )
})
