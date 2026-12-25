import type {
  CampaignSetupActions,
  CampaignSetupState,
} from '../../../browser/campaign-setup-actions.types.mjs'

export interface CampaignLaunchContainerProps {
  readonly setup: CampaignSetupState
  readonly actions: CampaignSetupActions
}
