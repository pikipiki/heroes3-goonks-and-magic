import type { AutosaveStatus } from './autosave.mjs'
import type { EngineState } from './engine/engine-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { MenuNavigation } from './game-menu-navigation.types.mjs'
import type { MenuRequests } from './game-menu-requests.types.mjs'
import type { GameMenuScreenState } from './game-menu-state.types.mjs'
import type { ListFiles } from './menu-storage.types.mjs'

export interface GameMenuActions
  extends
    Omit<MenuRequests, 'settleSave'>,
    Pick<MenuNavigation, 'back' | 'close' | 'show'> {
  readonly mountHostedMatch: (host: HTMLElement | null) => () => void
}

export interface GameMenuPictures {
  readonly mapMovement: string
  readonly enemyMovement: string
  readonly battleMovement: string
  readonly spellSelection: string
}

export interface GameMenuServices {
  readonly root: Element
  readonly state: StateSource<GameMenuScreenState>
  readonly actions: GameMenuActions
  readonly pictures: GameMenuPictures
  readonly hostname: string
}

export interface GameMenuOptions {
  readonly host: Element
  readonly root: Element
  readonly toggle: HTMLElement
  readonly send: SendOrder
  readonly listFiles: ListFiles
}

export interface GameMenuScreen {
  readonly isReady: () => boolean
  readonly observe: (state: EngineState) => void
  readonly settleSave: (result: AutosaveStatus) => void
  readonly openHome: () => void
  readonly openHostedMatch: () => void
}
