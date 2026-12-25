import type { FilterName } from '../browser/scenario-matching.types.mjs'
import type { ScenarioChoice } from '../utils/lobbyView.types'
import type { FilterField } from '../utils/scenarioFilters.types'

export interface ScenarioSearch {
  readonly query: string
  readonly fields: readonly FilterField[]
  readonly matches: readonly ScenarioChoice[]
  readonly filtersOpen: boolean
  readonly search: (query: string) => void
  readonly filter: (name: FilterName, value: string) => void
  readonly toggleFilters: (open: boolean) => void
  readonly reset: () => void
}
