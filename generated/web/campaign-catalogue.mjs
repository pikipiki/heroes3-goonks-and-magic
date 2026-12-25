import { readCampaignCatalogue } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { showCampaignCatalogue } from './ui/mui-runtime.mjs'
const CATALOGUE_KIND = 'campaign'
export function createCampaignCatalogue(menu, send) {
  const store = createStateStore({})
  function update(state) {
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
