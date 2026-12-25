import type { CampaignCatalogueState } from '../../../browser/engine/campaign-schema.mjs'
import type { StateSource } from '../../../browser/engine/state-store.mjs'

export interface CampaignCatalogueContainerProps {
  readonly state: StateSource<CampaignCatalogueState>
}
