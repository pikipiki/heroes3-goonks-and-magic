import { ThievesGuildContainer } from '../../containers/guild/ThievesGuildContainer/ThievesGuildContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { ThievesGuildPageProps } from './ThievesGuildPage.types'

export function ThievesGuildPage({
  services,
}: ThievesGuildPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <ThievesGuildContainer
        state={services.state}
        actions={services.actions}
        drawRadar={services.drawRadar}
      />
    </ScreenServicesProvider>
  )
}
