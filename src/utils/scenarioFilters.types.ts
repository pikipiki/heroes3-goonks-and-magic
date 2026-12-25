import type { FilterName } from '../browser/scenario-matching.types.mjs'

export interface FilterField {
  readonly name: FilterName
  readonly value: string
  readonly choices: readonly string[]
}

export interface ScenarioCriteria {
  readonly query: string
  readonly filters: Readonly<Record<FilterName, string>>
}
