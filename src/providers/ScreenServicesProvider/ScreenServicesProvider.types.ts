import type { ReactNode } from 'react'
import type { CampaignCatalogueState } from '../../browser/engine/campaign-schema.mjs'
import type { SendOrder } from '../../browser/engine/order-codes.mjs'
import type { StateSource } from '../../browser/engine/state-store.mjs'

export interface ScreenServices {
  readonly state: StateSource<CampaignCatalogueState>
  readonly send: SendOrder
}

export interface ScreenServicesProviderProps {
  readonly services: ScreenServices
  readonly children: ReactNode
}
