import { CampaignHeader } from '../../../components/campaign/CampaignHeader/CampaignHeader'
import { CampaignInterlude } from '../../../components/campaign/CampaignInterlude/CampaignInterlude'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import { CampaignLaunchContainer } from '../CampaignLaunchContainer/CampaignLaunchContainer'
import { CampaignPreparationContainer } from '../CampaignPreparationContainer/CampaignPreparationContainer'
import type { ReactNode } from 'react'
import type { CampaignSetupContainerProps } from './CampaignSetupContainer.types'

export function CampaignSetupContainer({
  state,
  actions,
}: CampaignSetupContainerProps): ReactNode {
  const translate = useTranslation()
  const setup = useSource(state)
  const { stage, screen } = setup
  const { campaignScenario: campaign } = screen
  const isIntroduction = stage === 'introduction'
  const isPreparation = stage === 'preparation'

  const fallback = translate(
    isIntroduction ? 'campaign.introduction' : 'campaign.starting',
  )

  return (
    <>
      <CampaignHeader
        eyebrow={translate('campaign.eyebrow')}
        title={
          campaign?.name ? (
            <Box component="bdi" translate="no">
              {campaign.name}
            </Box>
          ) : (
            fallback
          )
        }
        closeLabel={translate('common.close')}
        onClose={isPreparation ? actions.leave : undefined}
      />
      {isIntroduction && (
        <CampaignInterlude
          videoLabel={translate('campaign.introduction')}
          help={translate('campaign.introductionHelp')}
        />
      )}
      {stage === 'loading' && (
        <CampaignInterlude
          title={translate('campaign.starting')}
          help={translate('campaign.startingHelp')}
        />
      )}
      {isPreparation && campaign && (
        <CampaignPreparationContainer campaign={campaign} actions={actions} />
      )}
      <CampaignLaunchContainer setup={setup} actions={actions} />
    </>
  )
}
