import { HomeMenuContainer } from '../../containers/home/HomeMenuContainer/HomeMenuContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { HomePageProps } from './HomePage.types'

export function HomePage({ services }: HomePageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <HomeMenuContainer state={services.state} actions={services.actions} />
    </ScreenServicesProvider>
  )
}
