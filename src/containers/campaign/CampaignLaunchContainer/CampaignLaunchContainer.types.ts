import type {
  CampaignSetupActions,
  CampaignSetupState,
} from '../../../browser/campaign-setup.mjs'

export interface CampaignLaunchContainerProps {
  readonly setup: CampaignSetupState
  readonly actions: CampaignSetupActions
}
