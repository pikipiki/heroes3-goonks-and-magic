import { CampaignCataloguePage } from './pages/CampaignCataloguePage/CampaignCataloguePage'
import { renderScreen } from './ui/runtime.mjs'
import type { ScreenServices } from './providers/ScreenServicesProvider/ScreenServicesProvider.types'

export * from './ui/runtime.mjs'

export function showCampaignCatalogue(
  host: Element,
  services: ScreenServices,
): void {
  renderScreen(host, <CampaignCataloguePage services={services} />)
}
