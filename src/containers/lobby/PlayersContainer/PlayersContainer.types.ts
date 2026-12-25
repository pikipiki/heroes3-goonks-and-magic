import type { LobbyPlayer } from '../../../browser/engine/lobby-schema.mjs'
import type { PictureLibrary } from '../../../browser/picture-library.types.mjs'
import type { TownPickerControl } from '../../../hooks/useTownPicker.types'

export interface PlayersContainerProps {
  readonly root: Element
  readonly library: PictureLibrary
  readonly picker: TownPickerControl
  readonly players: readonly LobbyPlayer[]
  readonly waiting: boolean
  readonly disabled: boolean
  readonly onChooseTown: (color: number, town: number) => void
  readonly onChooseIncome: (color: number, income: number) => void
}
