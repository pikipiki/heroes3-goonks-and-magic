import { CampaignCatalogueContainer } from '../../containers/campaign/CampaignCatalogueContainer/CampaignCatalogueContainer'
import { ScreenServicesProvider } from '../../providers/ScreenServicesProvider/ScreenServicesProvider'
import './CampaignCataloguePage.css'
import type { ReactNode } from 'react'
import type { ScreenServices } from '../../browser/screen-services.mjs'

export interface CampaignCataloguePageProps {
  readonly services: ScreenServices
}

export const CampaignCataloguePage = ({
  services,
}: CampaignCataloguePageProps): ReactNode => (
  <ScreenServicesProvider services={services}>
    <CampaignCatalogueContainer />
  </ScreenServicesProvider>
)
