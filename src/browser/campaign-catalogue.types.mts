import type { CampaignCatalogueState } from './engine/campaign-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'

export interface CampaignCatalogueServices {
  readonly state: StateSource<CampaignCatalogueState>
  readonly send: SendOrder
}

export interface CampaignCatalogue {
  readonly update: (state: unknown) => void
}
