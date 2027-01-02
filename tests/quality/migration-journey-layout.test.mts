import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import {
  intactJourneyTitles,
  JOURNEY_FIXTURE,
  journeyFixtureLayout,
  readJourneyTitles,
} from './migration-journey-layout.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { activeTestTitles } from './player-journey-titles.mts'

const ORIGINAL = readFileSync(
  new URL('./fixtures/journeys-0451121f.txt', import.meta.url),
  'utf8',
)
const HELPER = 'tests/quality/player-journey-titles.mts'
const TITLES = readFileSync(
  new URL('./player-journey-titles.mts', import.meta.url),
  'utf8',
)
const LAYOUT = journeyFixtureLayout(ORIGINAL, JOURNEY_FIXTURE)

function readTitleHelper(path: string): string {
  return path === HELPER ? TITLES : 'unexpected'
}

test('requires both the exact original and the verified title reader', () => {
  const changed = ORIGINAL.replace('skipIf', 'ignored')
  const added = new Map([[HELPER, 'A']])

  expect(journeyFixtureLayout(ORIGINAL, 'elsewhere')).toBe(ORIGINAL)
  expect(journeyFixtureLayout(changed, JOURNEY_FIXTURE)).toBe(changed)
  expect(LAYOUT).not.toBe(ORIGINAL)
  expect(readJourneyTitles('elsewhere', added, readTitleHelper)).toBeUndefined()
  expect(
    readJourneyTitles(JOURNEY_FIXTURE, new Map(), readTitleHelper),
  ).toBeUndefined()
  expect(readJourneyTitles(JOURNEY_FIXTURE, added, readTitleHelper)).toBe(
    TITLES,
  )
  expect(intactJourneyTitles('elsewhere', undefined)).toBe(true)
  expect(intactJourneyTitles(JOURNEY_FIXTURE, undefined)).toBe(false)
  expect(intactJourneyTitles(JOURNEY_FIXTURE, TITLES)).toBe(true)
  expect(
    intactJourneyTitles(JOURNEY_FIXTURE, TITLES.replace('skipIf', 'ignored')),
  ).toBe(false)
  expect(
    guardedMigrationDifference(ORIGINAL, LAYOUT, JOURNEY_FIXTURE),
  ).toBeUndefined()
})

test.each([
  ['answers.length !== 1', 'false'],
  ['!context.exists(file)', 'false'],
  ['!callers[job]?.length', 'false'],
  ['!matrix.acceptedGaps.includes(gap)', 'false'],
  ['!context.titles(file).has(test)', 'false'],
])('rejects a changed proof at %s', (before, after) => {
  const changed = LAYOUT.replace(before, after)

  expect(changed).not.toBe(LAYOUT)
  expect(
    guardedMigrationDifference(ORIGINAL, changed, JOURNEY_FIXTURE),
  ).toBeDefined()
})

test.each([
  {
    source:
      "it('visible', run);test.skip('hidden',run);it('off',{skip:true},run)",
    expected: ['visible'],
  },
  { source: "describe.skip('group',()=>{it('nested', run)})", expected: [] },
  {
    source: "test.each([1])('row',run);it.each`column`('tabulated',run)",
    expected: ['row', 'tabulated'],
  },
  {
    source: 'it(`text`, run);it(variable,run);it();it(`dynamic ${name}`,run)',
    expected: ['text'],
  },
  {
    source:
      "it('case',{...settings,'other':true},run);it['each']([1])('row',run)",
    expected: ['case', 'row'],
  },
  {
    source:
      "(() => {})(); describe('suite',()=>{ test.runIf(flag)('off',run) })",
    expected: [],
  },
])('keeps the original discovery order for $source', ({ source, expected }) => {
  const actual = activeTestTitles(source)

  expect([...actual]).toEqual(expected)
})
