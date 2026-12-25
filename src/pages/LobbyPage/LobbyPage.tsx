import { LobbyContainer } from '../../containers/lobby/LobbyContainer/LobbyContainer'
import { ScenarioPreviewProvider } from '../../providers/ScenarioPreviewProvider/ScenarioPreviewProvider'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { LobbyPageProps } from './LobbyPage.types'

export function LobbyPage({ services }: LobbyPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <ScenarioPreviewProvider previews={services.previews}>
        <LobbyContainer
          root={services.root}
          state={services.state}
          library={services.library}
          actions={services.actions}
        />
      </ScenarioPreviewProvider>
    </ScreenServicesProvider>
  )
}
