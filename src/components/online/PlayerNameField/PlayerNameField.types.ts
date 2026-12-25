export interface PlayerNameFieldProps {
  readonly label: string
  readonly rule: string
  readonly value: string
  readonly disabled: boolean
  readonly onChange: (playerName: string) => void
}
