import { useState } from 'react'
import {
  EMPTY_CRITERIA,
  filterFields,
  matchingScenarios,
} from '../utils/scenarioFilters'
import type { FilterName } from '../browser/scenario-matching.types.mjs'
import type { ScenarioChoice } from '../utils/lobbyView.types'
import type { ScenarioSearch } from './useScenarioSearch.types'

export function useScenarioSearch(
  scenarios: readonly ScenarioChoice[],
): ScenarioSearch {
  const [criteria, setCriteria] = useState(EMPTY_CRITERIA)
  const [filtersOpen, setFiltersOpen] = useState(false)

  function search(query: string): void {
    setCriteria((current) => ({ ...current, query }))
  }

  function filter(name: FilterName, value: string): void {
    setCriteria((current) => ({
      ...current,
      filters: { ...current.filters, [name]: value },
    }))
  }

  function reset(): void {
    setCriteria(EMPTY_CRITERIA)
  }

  const fields = filterFields(scenarios, criteria.filters)
  const matches = matchingScenarios(scenarios, criteria)

  return {
    query: criteria.query,
    fields,
    matches,
    filtersOpen,
    search,
    filter,
    toggleFilters: setFiltersOpen,
    reset,
  }
}
