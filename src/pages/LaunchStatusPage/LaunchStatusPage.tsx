import { LaunchStatusContainer } from '../../containers/home/LaunchStatusContainer/LaunchStatusContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { LaunchStatusPageProps } from './LaunchStatusPage.types'

export function LaunchStatusPage({
  services,
}: LaunchStatusPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <LaunchStatusContainer
        state={services.state}
        actions={services.actions}
      />
    </ScreenServicesProvider>
  )
}
