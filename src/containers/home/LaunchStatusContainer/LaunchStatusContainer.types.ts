import type { StateSource } from '../../../browser/engine/state-store.mjs'
import type { HomeActions, HomeState } from '../../../browser/home-screen.mjs'

export interface LaunchStatusContainerProps {
  readonly state: StateSource<HomeState>
  readonly actions: HomeActions
}
