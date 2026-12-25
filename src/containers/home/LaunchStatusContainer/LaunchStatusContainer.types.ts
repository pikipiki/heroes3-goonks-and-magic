import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type {
  HomeActions,
  HomeState,
} from '../../../browser/home-screen.types.mjs'

export interface LaunchStatusContainerProps {
  readonly state: StateSource<HomeState>
  readonly actions: HomeActions
}
