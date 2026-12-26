export interface CommanderTreeChoiceProps {
  readonly choiceId: number
  readonly label: string
  readonly selected: boolean
  readonly onChoose: (choiceId: number) => void
}
