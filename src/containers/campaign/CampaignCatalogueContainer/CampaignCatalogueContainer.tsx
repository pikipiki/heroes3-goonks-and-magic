import {
  campaignOrders,
  windowOrders,
} from '../../../browser/engine/game-orders.mjs'
import { CampaignList } from '../../../components/campaign/CampaignList/CampaignList'
import { ScreenHeader } from '../../../components/layout/ScreenHeader/ScreenHeader'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { ReactNode } from 'react'
import type { CampaignCatalogueContainerProps } from './CampaignCatalogueContainer.types'

export function CampaignCatalogueContainer({
  state,
}: CampaignCatalogueContainerProps): ReactNode {
  const { campaigns = [] } = useSource(state)
  const { send } = useScreenServices()
  const translate = useTranslation()

  return (
    <>
      <ScreenHeader
        className="campaign-catalogue-controls"
        title={translate('campaign.title')}
        hint={translate('campaign.choose')}
        closeLabel={translate('common.close')}
        onClose={() => windowOrders.cancel(send)}
      />
      <CampaignList
        label={translate('campaign.available')}
        emptyMessage={translate('campaign.none')}
        campaigns={campaigns}
        onChoose={({ index }) => campaignOrders.choose(send, index)}
      />
    </>
  )
}
