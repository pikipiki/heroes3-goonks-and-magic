import { useTranslation } from '../../../hooks/useTranslation'
import {
  Button,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import { campaignStatus } from '../../../utils/campaignStatus'
import type { ReactNode } from 'react'
import type { CampaignLaunchContainerProps } from './CampaignLaunchContainer.types'

export function CampaignLaunchContainer({
  setup,
  actions,
}: CampaignLaunchContainerProps): ReactNode {
  const translate = useTranslation()
  const { stage, screen, starting, requested } = setup
  const canStart = Boolean(screen.campaignScenario?.canStart)
  const status = campaignStatus(setup)

  const isLocked = starting || requested !== null || !canStart

  return (
    <Stack
      component="footer"
      direction="row"
      spacing={1}
      useFlexGap
      className="ui-action-dock"
      data-ui-source-dock="true"
      data-ui-actions
    >
      {status && (
        <Typography component="p" variant="body2" role="status">
          {translate(status)}
        </Typography>
      )}
      {stage === 'introduction' && (
        <Button
          type="button"
          variant="contained"
          className="primary ui-button"
          data-ui-variant="filled"
          data-campaign-continue
          onClick={actions.skipIntroduction}
        >
          {translate('campaign.continue')}
        </Button>
      )}
      {stage === 'preparation' && (
        <Button
          type="button"
          variant="contained"
          className="primary ui-button"
          data-ui-variant="filled"
          data-campaign-start
          aria-busy={starting || undefined}
          disabled={isLocked}
          onClick={actions.start}
        >
          {translate(starting ? 'campaign.starting' : 'campaign.start')}
        </Button>
      )}
    </Stack>
  )
}
