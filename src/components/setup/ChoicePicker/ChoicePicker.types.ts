export interface PickerChoice {
  readonly id: number
  readonly label: string
}

export interface ChoicePickerLabels {
  readonly title: string
  readonly close: string
  readonly back: string
  readonly search: string
  readonly searchField: string
  readonly searchHint: string
  readonly empty: string
}

export interface ChoicePickerProps {
  readonly open: boolean
  readonly container: Element
  readonly labels: ChoicePickerLabels
  readonly picture: string
  readonly choices: readonly PickerChoice[]
  readonly onChoose: (choice: PickerChoice) => void
  readonly onClose: () => void
  readonly onClosed?: () => void
}

export type ChoiceSearchProps = Pick<
  ChoicePickerProps,
  'labels' | 'picture' | 'choices' | 'onChoose'
>
