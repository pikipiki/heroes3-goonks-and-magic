import type { ProgressionServices } from '../../../browser/progression-choices.mjs'
import type { ProgressionActions } from '../../../browser/progression-session.types.mjs'
import type { ProgressionView } from '../../../utils/progressionView.types'

export type ProgressionContainerProps = ProgressionServices

export interface ProgressionFooterProps {
  readonly view: ProgressionView
  readonly actions: ProgressionActions
}
