import type { LobbyScreenState } from '../../../browser/lobby-locks.mjs'
import type { LobbyActions } from '../../../browser/lobby-requests.mjs'
import type { PictureLibrary } from '../../../browser/picture-library.mjs'
import type { TownPickerControl } from '../../../hooks/useTownPicker.types'
import type { LobbyView } from '../../../utils/lobbyView.types'

export interface AdventureSettingsContainerProps {
  readonly root: Element
  readonly library: PictureLibrary
  readonly picker: TownPickerControl
  readonly screen: LobbyScreenState
  readonly view: LobbyView
  readonly actions: LobbyActions
}
