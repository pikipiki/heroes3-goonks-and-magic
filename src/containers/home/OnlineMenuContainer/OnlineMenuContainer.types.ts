import type {
  HomeActions,
  HomeState,
} from '../../../browser/home-screen.types.mjs'

export interface OnlineMenuContainerProps {
  readonly home: HomeState
  readonly actions: HomeActions
  readonly onBack: () => void
}
