import type { LobbyView, ScenarioChoice } from '../../../utils/lobbyView.types'

export interface ScenarioChoiceContainerProps {
  readonly root: Element
  readonly view: LobbyView
  readonly onChoose: (scenario: ScenarioChoice) => void
}
