import type {
  CampaignSetupActions,
  CampaignSetupState,
} from '../../../browser/campaign-setup-actions.mjs'

export interface CampaignLaunchContainerProps {
  readonly setup: CampaignSetupState
  readonly actions: CampaignSetupActions
}
