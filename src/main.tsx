import { CampaignCataloguePage } from './pages/CampaignCataloguePage/CampaignCataloguePage'
import { renderScreen } from './ui/runtime.mjs'
import type { ScreenServices } from './browser/screen-services.mjs'

export * from './ui/runtime.mjs'

export const showCampaignCatalogue = (
  host: Element,
  services: ScreenServices,
): void => renderScreen(host, <CampaignCataloguePage services={services} />)
