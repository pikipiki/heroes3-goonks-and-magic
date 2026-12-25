import type { FilterName } from '../../../browser/scenario-matching.types.mjs'
import type { SelectChoice } from '../../setup/SelectField/SelectField.types'

export interface LabelledFilter {
  readonly name: FilterName
  readonly label: string
  readonly value: string
  readonly choices: readonly SelectChoice[]
}

export interface ScenarioFiltersProps {
  readonly title: string
  readonly fields: readonly LabelledFilter[]
  readonly count: string
  readonly resetLabel: string
  readonly resettable: boolean
  readonly open: boolean
  readonly onToggle: (open: boolean) => void
  readonly onFilter: (name: FilterName, value: string) => void
  readonly onReset: () => void
}
