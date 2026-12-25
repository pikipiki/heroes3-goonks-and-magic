import type { PreviewState } from '../../../browser/scenario-preview-source.types.mjs'
import type { ScenarioChoice } from '../../../utils/lobbyView.types'

export interface ScenarioTileProps {
  readonly scenario: ScenarioChoice
  readonly preview: PreviewState | null
  readonly description?: string | undefined
  readonly onChoose: (scenario: ScenarioChoice) => void
}
