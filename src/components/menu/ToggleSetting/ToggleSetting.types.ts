export interface ToggleSettingProps {
  readonly label: string
  readonly help: string
  readonly picture?: string
  readonly checked: boolean
  readonly disabled?: boolean
  readonly onChange: (checked: boolean) => void
}
