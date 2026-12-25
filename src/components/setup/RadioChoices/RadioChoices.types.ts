export interface RadioChoice {
  readonly value: number
  readonly label: string
  readonly icon?: string | undefined
}

export interface RadioChoicesProps {
  readonly className: string
  readonly labelledBy: string
  readonly choices: readonly RadioChoice[]
  readonly value: number | undefined
  readonly disabled?: boolean
  readonly onChoose: (value: number, control: HTMLInputElement) => void
}
