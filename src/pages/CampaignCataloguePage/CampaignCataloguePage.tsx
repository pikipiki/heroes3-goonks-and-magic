import { CampaignCatalogueContainer } from '../../containers/campaign/CampaignCatalogueContainer/CampaignCatalogueContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import './CampaignCataloguePage.css'
import type { ReactNode } from 'react'
import type { CampaignCataloguePageProps } from './CampaignCataloguePage.types'

export function CampaignCataloguePage({
  services,
}: CampaignCataloguePageProps): ReactNode {
  return (
    <ScreenServicesProvider services={services}>
      <CampaignCatalogueContainer state={services.state} />
    </ScreenServicesProvider>
  )
}
