import type { HomeState } from '../../../browser/home-screen.types.mjs'

export interface HomeChoicesContainerProps {
  readonly home: HomeState
  readonly returning: boolean
  readonly onOpenOnline: () => void
}
