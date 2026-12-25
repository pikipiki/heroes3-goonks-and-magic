import type { CampaignSetupState } from '../browser/campaign-setup-actions.types.mjs'
import type { MessageKey } from '../i18n/messages'

export function campaignStatus({
  stage,
  screen,
  starting,
  requested,
}: CampaignSetupState): MessageKey | null {
  if (stage === 'introduction') {
    return null
  }

  if (stage === 'loading') {
    return 'campaign.loading'
  }

  if (starting) {
    return 'campaign.starting'
  }

  if (requested !== null) {
    return 'campaign.updating'
  }

  return screen.campaignScenario?.canStart
    ? 'setup.ready'
    : 'campaign.bonusMissing'
}
