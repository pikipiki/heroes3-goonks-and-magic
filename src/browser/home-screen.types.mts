import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { LaunchAction, PendingLaunch } from './menu-launch.mjs'

export interface OnlineChoices {
  readonly device: boolean
  readonly hosted: boolean
}

export interface HomeState {
  readonly connecting: boolean
  readonly launch: PendingLaunch | null
  readonly online: OnlineChoices
}

export interface HomeActions {
  readonly openHostedMatch: () => void
  readonly restart: (action: LaunchAction) => void
}

export interface HomeServices {
  readonly state: StateSource<HomeState>
  readonly send: SendOrder
  readonly actions: HomeActions
}

export interface HomeScreenOptions {
  readonly menu: HTMLElement
  readonly play: Element
  readonly send: SendOrder
}

export interface HomeScreen {
  readonly update: (mode: string) => void
  readonly showLaunch: (launch: PendingLaunch | null) => void
}
