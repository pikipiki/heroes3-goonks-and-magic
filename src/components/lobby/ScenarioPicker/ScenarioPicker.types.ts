import type { ReactNode } from 'react'
import type {
  PickerDialogLabels,
  PickerDialogProps,
} from '../../setup/PickerDialog/PickerDialog.types'
import type { SearchFieldProps } from '../../setup/SearchField/SearchField.types'
import type { ScenarioFiltersProps } from '../ScenarioFilters/ScenarioFilters.types'

export interface ScenarioPickerProps extends Omit<
  PickerDialogProps,
  'kind' | 'labels'
> {
  readonly labels: PickerDialogLabels
  readonly search: SearchFieldProps
  readonly filters: ScenarioFiltersProps
  readonly emptyMessage: string | null
  readonly children: ReactNode
}
