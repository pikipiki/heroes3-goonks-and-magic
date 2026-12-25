export interface SelectChoice {
  readonly value: string
  readonly label: string
}

export interface SelectSettingProps {
  readonly label: string
  readonly choices: readonly SelectChoice[]
  readonly value: string
  readonly onChange: (value: string) => void
}
