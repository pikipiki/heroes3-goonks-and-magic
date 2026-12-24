import { readCampaignCatalogue } from './engine/state-check.mjs'
import { createScreenServices } from './screen-services.mjs'
import { showCampaignCatalogue } from './ui/mui-runtime.mjs'
const CATALOGUE_KIND = 'campaign'
export function createCampaignCatalogue(menu, send) {
  const { services, publish } = createScreenServices(send)
  return {
    update(state) {
      const catalogue = readCampaignCatalogue(state)
      if (catalogue) {
        publish(catalogue)
      }
      if (menu.dataset['kind'] === CATALOGUE_KIND) {
        return
      }
      menu.dataset['kind'] = CATALOGUE_KIND
      showCampaignCatalogue(menu, services)
    },
  }
}
