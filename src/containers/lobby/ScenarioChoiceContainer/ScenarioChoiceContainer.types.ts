import type { LobbyView } from '../../../utils/lobbyView.types'

export interface ScenarioChoiceContainerProps {
  readonly root: Element
  readonly view: LobbyView
  readonly onChoose: (index: number) => void
}
