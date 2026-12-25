import type { FilterName } from '../../../browser/scenario-matching.mjs'
import type { SelectChoice } from '../../setup/SelectSetting/SelectSetting.types'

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
