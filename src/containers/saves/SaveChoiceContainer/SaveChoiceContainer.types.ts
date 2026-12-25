import type { SavedGamesView } from '../../../utils/savedGamesView.types'

export interface SaveChoiceContainerProps {
  readonly root: Element
  readonly view: SavedGamesView
  readonly onChoose: (index: number) => void
}
