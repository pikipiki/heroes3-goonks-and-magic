import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type {
  HomeActions,
  HomeState,
} from '../../../browser/home-screen.types.mjs'

export interface HomeMenuContainerProps {
  readonly state: StateSource<HomeState>
  readonly actions: HomeActions
}

export interface HomeViewsProps {
  readonly home: HomeState
  readonly actions: HomeActions
}

export type HomeView = 'home' | 'online' | 'returning'
