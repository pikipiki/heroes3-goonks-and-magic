import { expect, test } from 'vitest'
import { requireFixture } from '../../work/browser-tests/qualify-town-fixture.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const CITY = 'work/browser-tests/qualify-city-scenes.mts'
const CAVE = 'work/browser-tests/qualify-cave-demolition.mts'
const IMPORT = "import {requireFixture} from './qualify-town-fixture.mts';"
const READ = 'route.request().postDataJSON()'
const NATIVE = "JSON.parse(await readFile(nativePath, 'utf8'))"
const TURN = 'requireFixture(' + READ + ", 'turn')"
const ORIGINAL = 'boundary.commands.push(' + READ + '.action)'
const CANDIDATE = 'boundary.commands.push(' + TURN + '.action)'

test('validates town commands without replacing the input', () => {
  const turn = { action: 3, label: 'turn' }
  const numbers = [1, 2]

  expect(requireFixture(turn, 'turn')).toBe(turn)
  expect(requireFixture(numbers, 'command')).toBe(numbers)
  expect(() => requireFixture(null, 'turn')).toThrow()
  expect(() => requireFixture({ action: '3' }, 'turn')).toThrow()
  expect(() => requireFixture([1, '2'], 'command')).toThrow()
  expect(() =>
    requireFixture({ before: {}, demolished: {} }, 'demolition'),
  ).toThrow()
})

test.each([
  [CITY, READ, 'turn'],
  ['work/browser-tests/qualify-tavern-candidate.mts', READ, 'candidate'],
  ['work/browser-tests/qualify-commander-states.mts', READ, 'candidate'],
  ['work/browser-tests/qualify-campaign-bonus.mts', READ, 'bonus'],
  ['work/browser-tests/qualify-town-transfer.mts', READ, 'command'],
  [CAVE, READ, 'command'],
  [CAVE, NATIVE, 'demolition'],
])('allows a guard for the original %s read of %s', (target, read, schema) => {
  const guarded =
    IMPORT + 'const value = requireFixture(' + read + ", '" + schema + "')"

  expect(
    guardedMigrationDifference('const value = ' + read, guarded, target),
  ).toBeUndefined()
})

test('keeps the posted action in its original position', () => {
  expect(
    guardedMigrationDifference(ORIGINAL, IMPORT + CANDIDATE, CITY),
  ).toBeUndefined()
  expect(
    guardedMigrationDifference(
      ORIGINAL,
      IMPORT + CANDIDATE,
      'tests/quality/other.test.mts',
    ),
  ).toBeDefined()
})

test.each([
  ['.push(', '.unshift('],
  ['.action', '.order'],
  ['.action', '?.action'],
  ['.request()', '.request(1)'],
  ['.postDataJSON()', '.postData()'],
  ["'turn'", "'unknown'"],
  ["'turn'", "'bonus'"],
  ['qualify-town-fixture', 'other'],
])('rejects a change from %s to %s', (part, replacement) => {
  const edited = (IMPORT + CANDIDATE).replace(part, replacement)

  expect(guardedMigrationDifference(ORIGINAL, edited, CITY)).toBeDefined()
})

test.each([
  'read()',
  'route.request()?.postDataJSON()',
  'route.request().postDataJSON(next())',
  'input',
])('rejects an unrelated guard around %s', (read) => {
  const prior = ORIGINAL.replace(READ, read)
  const proposed = IMPORT + CANDIDATE.replace(READ, read)

  expect(guardedMigrationDifference(prior, proposed, CITY)).toBeDefined()
})

test('validates selections and preserves additional command arguments', () => {
  const bonus = [66, 1, 0, 0, 0, 0]
  const candidate = { opcode: 72, index: 0 }

  expect(requireFixture(bonus, 'bonus')).toBe(bonus)
  expect(requireFixture(candidate, 'candidate')).toBe(candidate)
  expect(() => requireFixture([66], 'bonus')).toThrow()
  expect(() => requireFixture([66, 1, '0'], 'bonus')).toThrow()
  expect(() => requireFixture({ opcode: 72 }, 'candidate')).toThrow()
  expect(() =>
    requireFixture({ opcode: '72', index: 0 }, 'candidate'),
  ).toThrow()
})
