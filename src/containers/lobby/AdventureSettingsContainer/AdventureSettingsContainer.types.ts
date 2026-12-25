import type { LobbyScreenState } from '../../../browser/lobby-locks.types.mjs'
import type { LobbyActions } from '../../../browser/lobby-requests.types.mjs'
import type { PictureLibrary } from '../../../browser/picture-library.types.mjs'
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
