import { SavedGamesContainer } from '../../containers/saves/SavedGamesContainer/SavedGamesContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { SavedGamesPageProps } from './SavedGamesPage.types'

export function SavedGamesPage({ services }: SavedGamesPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <SavedGamesContainer
        root={services.root}
        state={services.state}
        actions={services.actions}
      />
    </ScreenServicesProvider>
  )
}
