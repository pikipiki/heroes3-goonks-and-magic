import type { MessageKey } from '../../../i18n/messages'

export interface DifficultyContainerProps {
  readonly level: number
  readonly busy?: boolean
  readonly disabled: boolean
  readonly onChoose: (level: number) => void
}

export interface DifficultyTexts {
  readonly name: MessageKey
  readonly help: MessageKey
}
