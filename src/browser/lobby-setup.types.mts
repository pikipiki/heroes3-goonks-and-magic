import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { LobbyScreenState } from './lobby-locks.types.mjs'
import type { MapRequestState } from './lobby-map-request.mjs'
import type { LobbyActions } from './lobby-requests.types.mjs'
import type { PictureLibrary } from './picture-library.types.mjs'
import type { PreviewLibrary } from './scenario-preview-source.types.mjs'

export interface LobbyServices {
  readonly root: Element
  readonly state: StateSource<LobbyScreenState>
  readonly library: PictureLibrary
  readonly previews: PreviewLibrary
  readonly send: SendOrder
  readonly actions: LobbyActions
}

export interface LobbySetupOptions {
  readonly root: Element
  readonly menu: HTMLElement
  readonly send: SendOrder
  readonly onChange: (state?: MapRequestState | null) => void
}

export interface LobbySetup {
  readonly observe: (state: MapRequestState) => boolean
  readonly update: (state: MapRequestState) => void
  readonly isStarting: () => boolean
  readonly abandon: () => void
}
