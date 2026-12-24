import { Box, Button, Typography } from '../../../ui/components.mjs'
import './CampaignList.css'
import type { ReactNode } from 'react'
import type { Campaign } from '../../../browser/engine/campaign-schema.mjs'

export interface CampaignListProps {
  readonly label: string
  readonly emptyMessage: string
  readonly campaigns: readonly Campaign[]
  readonly onChoose: (campaign: Campaign) => void
}

export const CampaignList = ({
  label,
  emptyMessage,
  campaigns,
  onChoose,
}: CampaignListProps): ReactNode => (
  <Box className="campaign-list" role="group" aria-label={label}>
    {campaigns.map((campaign) => (
      <Button
        key={campaign.index}
        type="button"
        className="ui-button campaign-list__campaign"
        data-ui-variant="tonal"
        data-campaign={campaign.index}
        onClick={() => onChoose(campaign)}
      >
        <bdi translate="no">{campaign.name}</bdi>
      </Button>
    ))}
    {campaigns.length === 0 && (
      <Typography component="p" variant="body2">
        {emptyMessage}
      </Typography>
    )}
  </Box>
)
