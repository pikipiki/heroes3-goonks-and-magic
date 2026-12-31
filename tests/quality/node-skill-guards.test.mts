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
