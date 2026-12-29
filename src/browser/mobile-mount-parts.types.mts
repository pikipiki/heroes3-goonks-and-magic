import type { createBattlePanel } from './battle-panel.mjs'
import type { protectBattleControls } from './battle-controls.mjs'
import type { createBattleResult } from './battle-result.mjs'
import type { createDialogPresentation } from './dialog-presentation.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { createGameCalendar } from './game-calendar.mjs'
import type { createHomeScreen } from './home-screen.mjs'
import type { createLobbySetup } from './lobby-setup.mjs'
import type { LobbySetupOptions } from './lobby-setup.types.mjs'
import type { createMobileBattleViewControl } from './mobile-battle-view.mjs'
import type { MobilePointer } from './mobile-pointer.types.mjs'
import type { createCanvasSizer } from './mobile-render.mjs'
import type {
  MobilePanels,
  MobileSceneSurfaces,
  MobileShellControls,
  MobileShellMount,
} from './mobile-shell-mount.types.mjs'
import type { createSceneControls } from './scene-controls.mjs'
import type { createSceneLabels } from './scene-labels.mjs'
import type { createWeeklyRecruits } from './weekly-recruits.mjs'

export interface MobileMountPartCallbacks {
  readonly command: SendOrder
  readonly pointer: MobilePointer['send']
  readonly refresh: () => void
  readonly pressBuilding: (buildingId: number) => void
  readonly toggleBattleView: () => void
  readonly lobbyChanged: LobbySetupOptions['onChange']
}

export interface MountedMobileScenery {
  readonly parts: MobileShellControls
  readonly surfaces: MobileSceneSurfaces
  readonly sceneControls: ReturnType<typeof createSceneControls>
  readonly sceneLabels: ReturnType<typeof createSceneLabels>
  readonly battleViewControl: ReturnType<typeof createMobileBattleViewControl>
  readonly sceneSize: ReturnType<typeof createCanvasSizer>
  readonly panels: MobilePanels
}

export interface MountedMobileParts {
  readonly shell: MobileShellMount
  readonly scenery: MountedMobileScenery
  readonly battleResult: ReturnType<typeof createBattleResult>
  readonly battleControls: ReturnType<typeof protectBattleControls>
  readonly battlePanelView: ReturnType<typeof createBattlePanel>
  readonly dialogPresentation: ReturnType<typeof createDialogPresentation>
  readonly updateCalendar: ReturnType<typeof createGameCalendar>
  readonly weeklyRecruits: ReturnType<typeof createWeeklyRecruits>
  readonly home: ReturnType<typeof createHomeScreen>
  readonly lobbySetup: ReturnType<typeof createLobbySetup>
}
