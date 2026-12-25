import { readCampaignCatalogue } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { showCampaignCatalogue } from './ui/mui-runtime.mjs'
import type { CampaignCatalogueState } from './engine/campaign-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.mjs'

export interface CampaignCatalogueServices {
  readonly state: StateSource<CampaignCatalogueState>
  readonly send: SendOrder
}

export interface CampaignCatalogue {
  readonly update: (state: unknown) => void
}

const CATALOGUE_KIND = 'campaign'

export function createCampaignCatalogue(
  menu: HTMLElement,
  send: SendOrder,
): CampaignCatalogue {
  const store = createStateStore<CampaignCatalogueState>({})

  function update(state: unknown): void {
    const catalogue = readCampaignCatalogue(state)

    if (catalogue) {
      store.publish(catalogue)
    }

    if (menu.dataset['kind'] === CATALOGUE_KIND) {
      return
    }

    menu.dataset['kind'] = CATALOGUE_KIND
    showCampaignCatalogue(menu, { state: store, send })
  }

  return { update }
}
