import { TavernContainer } from '../../containers/town/TavernContainer/TavernContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { TavernPageProps } from './TavernPage.types'

export function TavernPage({ services }: TavernPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <TavernContainer
        state={services.state}
        pressScene={services.pressScene}
      />
    </ScreenServicesProvider>
  )
}
