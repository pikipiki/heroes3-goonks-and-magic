import { CampaignSetupContainer } from '../../containers/campaign/CampaignSetupContainer/CampaignSetupContainer'
import type { ReactNode } from 'react'
import type { CampaignSetupPageProps } from './CampaignSetupPage.types'

export function CampaignSetupPage({
  services: { state, actions },
}: CampaignSetupPageProps): ReactNode {
  return <CampaignSetupContainer state={state} actions={actions} />
}
