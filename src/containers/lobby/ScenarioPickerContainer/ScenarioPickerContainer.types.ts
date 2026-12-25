import type { ScenarioChoice } from '../../../utils/lobbyView.types'

export interface ScenarioPickerContainerProps {
  readonly root: Element
  readonly open: boolean
  readonly scenarios: readonly ScenarioChoice[]
  readonly onChoose: (scenario: ScenarioChoice) => void
  readonly onClose: () => void
  readonly onClosed: () => void
}
