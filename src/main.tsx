import { CampaignCataloguePage } from './pages/CampaignCataloguePage/CampaignCataloguePage'
import { GameMenuPage } from './pages/GameMenuPage/GameMenuPage'
import { HomePage } from './pages/HomePage/HomePage'
import { LaunchStatusPage } from './pages/LaunchStatusPage/LaunchStatusPage'
import { LobbyPage } from './pages/LobbyPage/LobbyPage'
import { SavedGamesPage } from './pages/SavedGamesPage/SavedGamesPage'
import { renderScreen } from './ui/runtime.mjs'
import type { CampaignCatalogueServices } from './browser/campaign-catalogue.mjs'
import type { GameMenuServices } from './browser/game-menu-screen.mjs'
import type { HomeServices } from './browser/home-screen.mjs'
import type { LobbyServices } from './browser/lobby-setup.mjs'
import type { SavedGamesServices } from './browser/saved-games.mjs'

export * from './ui/runtime.mjs'

export function showCampaignCatalogue(
  host: Element,
  services: CampaignCatalogueServices,
): void {
  renderScreen(host, <CampaignCataloguePage services={services} />)
}

export function showGameMenu(host: Element, services: GameMenuServices): void {
  renderScreen(host, <GameMenuPage services={services} />)
}

export function showHome(host: Element, services: HomeServices): void {
  renderScreen(host, <HomePage services={services} />)
}

export function showLaunchStatus(host: Element, services: HomeServices): void {
  renderScreen(host, <LaunchStatusPage services={services} />)
}

export function showSavedGames(
  host: Element,
  services: SavedGamesServices,
): void {
  renderScreen(host, <SavedGamesPage services={services} />)
}

export function showLobby(host: Element, services: LobbyServices): void {
  renderScreen(host, <LobbyPage services={services} />)
}
