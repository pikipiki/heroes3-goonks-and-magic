export interface SelectChoice {
  readonly value: string
  readonly label: string
}

export interface SelectFieldProps {
  readonly label: string
  readonly choices: readonly SelectChoice[]
  readonly value: string
  readonly disabled?: boolean
  readonly onEnter?: () => void
  readonly onLeave?: () => void
  readonly onChange: (value: string) => void
}
