import { CampaignCataloguePage } from './pages/CampaignCataloguePage/CampaignCataloguePage'
import { HomePage } from './pages/HomePage/HomePage'
import { LaunchStatusPage } from './pages/LaunchStatusPage/LaunchStatusPage'
import { renderScreen } from './ui/runtime.mjs'
import type { CampaignCatalogueServices } from './browser/campaign-catalogue.mjs'
import type { HomeServices } from './browser/home-screen.mjs'

export * from './ui/runtime.mjs'

export function showCampaignCatalogue(
  host: Element,
  services: CampaignCatalogueServices,
): void {
  renderScreen(host, <CampaignCataloguePage services={services} />)
}

export function showHome(host: Element, services: HomeServices): void {
  renderScreen(host, <HomePage services={services} />)
}

export function showLaunchStatus(host: Element, services: HomeServices): void {
  renderScreen(host, <LaunchStatusPage services={services} />)
}
