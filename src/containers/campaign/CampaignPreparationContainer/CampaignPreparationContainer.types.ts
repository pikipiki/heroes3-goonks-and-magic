import type { CampaignSetupActions } from '../../../browser/campaign-setup-actions.types.mjs'
import type { CampaignSetupData } from '../../../browser/engine/campaign-setup-schema.mjs'

export interface CampaignPreparationContainerProps {
  readonly campaign: CampaignSetupData
  readonly actions: CampaignSetupActions
}
