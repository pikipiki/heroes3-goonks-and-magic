import type {
  PickerDialogLabels,
  PickerDialogProps,
} from '../PickerDialog/PickerDialog.types'

export interface PickerChoice {
  readonly id: number
  readonly label: string
}

export interface ChoicePickerLabels extends PickerDialogLabels {
  readonly search: string
  readonly searchField: string
  readonly searchHint: string
  readonly empty: string
}

export interface ChoicePickerProps extends Omit<
  PickerDialogProps,
  'children' | 'kind' | 'labels'
> {
  readonly labels: ChoicePickerLabels
  readonly picture: string
  readonly choices: readonly PickerChoice[]
  readonly onChoose: (choice: PickerChoice) => void
}

export type ChoiceSearchProps = Pick<
  ChoicePickerProps,
  'labels' | 'picture' | 'choices' | 'onChoose'
>
