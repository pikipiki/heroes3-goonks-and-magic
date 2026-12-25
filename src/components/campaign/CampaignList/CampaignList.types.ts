import type { Campaign } from '../../../browser/engine/campaign-schema.mjs'

export interface CampaignListProps {
  readonly label: string
  readonly emptyMessage: string
  readonly campaigns: readonly Campaign[]
  readonly onChoose: (campaign: Campaign) => void
}
