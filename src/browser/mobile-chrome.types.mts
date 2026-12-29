import type { createCampaignCatalogue } from './campaign-catalogue.mjs'
import type { createGameCalendar } from './game-calendar.mjs'
import type { HomeScreen } from './home-screen.types.mjs'
import type { createLobbySetup } from './lobby-setup.mjs'
import type { createSavedGames } from './saved-games.mjs'
import type { createSceneControls } from './scene-controls.mjs'
import type { SceneTitleState } from './scene-texts.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export type MobileChromeState = SceneTitleState &
  Parameters<ReturnType<typeof createGameCalendar>>[0] &
  Parameters<ReturnType<typeof createLobbySetup>['update']>[0] & {
    readonly mode: string
    readonly resourceTypes?: unknown
  }

export interface MobileChromeOptions {
  readonly root: HTMLElement
  readonly title: HTMLElement
  readonly resources: HTMLElement
  readonly menu: HTMLElement
  readonly resourcesMount: PanelMount
  readonly navigationMount: PanelMount
  readonly menuMount: PanelMount
  readonly sceneControls: ReturnType<typeof createSceneControls>
  readonly current: () => MobileChromeState
  readonly recruitsOpen: () => boolean
  readonly updateCalendar: ReturnType<typeof createGameCalendar>
  readonly home: Pick<HomeScreen, 'update'>
  readonly lobby: Pick<ReturnType<typeof createLobbySetup>, 'update'>
  readonly savedGames: Pick<ReturnType<typeof createSavedGames>, 'update'>
  readonly campaignCatalogue: Pick<
    ReturnType<typeof createCampaignCatalogue>,
    'update'
  >
}
