import type { RadioChoice } from '../../setup/RadioChoices/RadioChoices.types'

export interface WogRuleProps {
  readonly title: string
  readonly help: string
  readonly choices: readonly RadioChoice[]
  readonly value: number | undefined
  readonly disabled: boolean
  readonly onChoose: (value: number) => void
}
