import { MageGuildContainer } from '../../containers/guild/MageGuildContainer/MageGuildContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { MageGuildPageProps } from './MageGuildPage.types'

export function MageGuildPage({ services }: MageGuildPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <MageGuildContainer
        state={services.state}
        actions={services.actions}
        pictures={services.pictures}
        attachScene={services.attachScene}
      />
    </ScreenServicesProvider>
  )
}
