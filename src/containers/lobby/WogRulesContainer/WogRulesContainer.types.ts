import type { LobbyRules } from '../../../utils/lobbyView.types'

export interface WogRulesContainerProps {
  readonly rules: LobbyRules | null
  readonly disabled: boolean
  readonly onChoose: (index: number, value: number) => void
}
