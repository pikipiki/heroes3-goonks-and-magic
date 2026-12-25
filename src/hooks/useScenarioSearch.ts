import { useState } from 'react'
import {
  EMPTY_CRITERIA,
  filterFields,
  matchingScenarios,
} from '../utils/scenarioFilters'
import type { FilterName } from '../browser/scenario-matching.mjs'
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

  return {
    query: criteria.query,
    fields: filterFields(scenarios, criteria.filters),
    matches: matchingScenarios(scenarios, criteria),
    filtersOpen,
    search,
    filter,
    toggleFilters: setFiltersOpen,
    reset,
  }
}
