import { expect, it } from 'vitest'
import {
  EMPTY_CRITERIA,
  filterFields,
  matchingScenarios,
} from './scenarioFilters'

const DRAGON_PASS = {
  index: 0,
  name: 'Dragon Pass',
  title: 'Le défilé du dragon',
  details: '',
  seats: { width: 144, height: 144, players: 5, humans: 2, castleChoices: 2 },
}
const RIVER = {
  index: 1,
  name: 'River',
  title: 'River',
  details: '',
  seats: { width: 36, height: 36, players: 2, humans: 1, castleChoices: 0 },
}
const SCENARIOS = [DRAGON_PASS, RIVER]
const { filters: NO_FILTER } = EMPTY_CRITERIA

it('offers only the values that the scenarios have', () => {
  expect(
    filterFields(SCENARIOS, { ...NO_FILTER, players: '2', size: 'G' }),
  ).toEqual([
    { name: 'humans', value: '', choices: ['1', '2'] },
    { name: 'computers', value: '', choices: ['1', '3'] },
    { name: 'size', value: '', choices: ['S', 'XL'] },
    { name: 'players', value: '2', choices: ['2', '5'] },
    { name: 'faction', value: '', choices: ['choice', 'fixed'] },
  ])
})

it.each([
  [{ query: ' DEFILE ', filters: NO_FILTER }, [DRAGON_PASS]],
  [{ query: '', filters: { ...NO_FILTER, faction: 'fixed' } }, [RIVER]],
  [{ query: '', filters: { ...NO_FILTER, computers: '3' } }, [DRAGON_PASS]],
  [{ query: 'river', filters: { ...NO_FILTER, size: 'XL' } }, []],
  [{ query: '', filters: { ...NO_FILTER, size: 'G' } }, SCENARIOS],
])('keeps the scenarios that fit %j', (criteria, expected) => {
  expect(matchingScenarios(SCENARIOS, criteria)).toEqual(expected)
})
