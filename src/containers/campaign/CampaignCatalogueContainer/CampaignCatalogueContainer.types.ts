import type { CampaignCatalogueState } from '../../../browser/engine/campaign-schema.mjs'
import type { StateSource } from '../../../browser/engine/state-store.types.mjs'

export interface CampaignCatalogueContainerProps {
  readonly state: StateSource<CampaignCatalogueState>
}
