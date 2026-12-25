import type { RadioChoice } from '../RadioChoices/RadioChoices.types'

export interface RadioSettingProps {
  readonly name?: string
  readonly title: string
  readonly choices: readonly RadioChoice[]
  readonly value: number
  readonly help?: string | undefined
  readonly disabled?: boolean
  readonly onChoose: (value: number) => void
}
