import { MarketContainer } from '../../containers/market/MarketContainer/MarketContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { MarketPageProps } from './MarketPage.types'

export function MarketPage({ services }: MarketPageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <MarketContainer
        state={services.state}
        actions={services.actions}
        sections={services.sections}
        pictureOf={services.pictureOf}
        showClassic={services.showClassic}
      />
    </ScreenServicesProvider>
  )
}
