import {
  computerChoices,
  fitsFilters,
  humanChoices,
  humansFor,
  playerChoices,
  sizeChoices,
} from '../browser/scenario-matching.mjs'
import { searchKey } from '../browser/search-key.mjs'
import type {
  FilterName,
  FilterValues,
  ScenarioMap,
} from '../browser/scenario-matching.types.mjs'
import type { ScenarioChoice } from './lobbyView.types'
import type { FilterField, ScenarioCriteria } from './scenarioFilters.types'

const FILTER_NAMES: readonly FilterName[] = [
  'humans',
  'computers',
  'size',
  'players',
  'faction',
]

export const EMPTY_CRITERIA: ScenarioCriteria = {
  query: '',
  filters: { humans: '', computers: '', size: '', players: '', faction: '' },
}

function choicesOf(
  name: FilterName,
  maps: readonly ScenarioMap[],
): readonly string[] {
  switch (name) {
    case 'humans':
      return humanChoices(maps).map(String)
    case 'computers':
      return computerChoices(maps).map(String)
    case 'size':
      return sizeChoices(maps)
    case 'players':
      return playerChoices(maps).map(String)
    case 'faction':
      return ['choice', 'fixed']
  }
}

export function filterFields(
  scenarios: readonly ScenarioChoice[],
  filters: FilterValues,
): readonly FilterField[] {
  const maps = scenarios.map(({ seats }) => seats)

  return FILTER_NAMES.map((name) => {
    const choices = choicesOf(name, maps)
    const value = choices.includes(filters[name]) ? filters[name] : ''

    return { name, value, choices }
  })
}

function usableFilters(fields: readonly FilterField[]): FilterValues {
  return fields.reduce<FilterValues>(
    (filters, { name, value }) => ({ ...filters, [name]: value }),
    EMPTY_CRITERIA.filters,
  )
}

export function matchingScenarios(
  scenarios: readonly ScenarioChoice[],
  { query, filters }: ScenarioCriteria,
): readonly ScenarioChoice[] {
  const wanted = searchKey(query.trim())
  const usable = usableFilters(filterFields(scenarios, filters))

  return scenarios.filter(
    ({ title, seats }) =>
      searchKey(title).includes(wanted) &&
      fitsFilters(seats, usable, humansFor(seats, usable)),
  )
}
