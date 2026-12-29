import type { BattlePoint } from './battle-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MobileArtwork } from './mobile-artwork.types.mjs'
import type { MobileBattleDisplay } from './mobile-battle-display.types.mjs'
import type { MobileCombatPanel } from './mobile-combat-panel.types.mjs'
import type {
  MobileEngineControls,
  MobileNativeInput,
} from './mobile-engine-controls.types.mjs'
import type { MobileGameInteraction } from './mobile-game-interaction.types.mjs'
import type { MobileGameViews } from './mobile-game-views.types.mjs'
import type { LobbySetupOptions } from './lobby-setup.types.mjs'
import type { MobileMenus } from './mobile-menus.types.mjs'
import type { MountedMobileParts } from './mobile-mount-parts.types.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { MobileOverlays } from './mobile-overlays.types.mjs'
import type { MobilePlayfield } from './mobile-playfield.types.mjs'
import type { MobilePointer } from './mobile-pointer.types.mjs'
import type { MobileSceneRenderer } from './mobile-scene-renderer.types.mjs'
import type { MobileSession } from './mobile-session.types.mjs'
import type { RecruitmentHallOptions } from './recruitment-hall.types.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export interface MobileRuntimeCore {
  readonly model: MobileMountState
  readonly mounted: MountedMobileParts
  readonly engine: MobileEngineControls
  readonly input: MobileNativeInput
}

export interface MobileRuntimeRendering {
  readonly battleDisplay: MobileBattleDisplay
  readonly artwork: MobileArtwork
  readonly combatPanel: MobileCombatPanel
  readonly showBattleInspection: (refresh?: boolean) => void
  readonly views: MobileGameViews
  readonly renderer: MobileSceneRenderer
}

export type MobileBattleRendering = Pick<
  MobileRuntimeRendering,
  'battleDisplay' | 'artwork' | 'combatPanel' | 'showBattleInspection'
>

export interface MobileRuntimeViews {
  readonly menus: MobileMenus
  readonly session: MobileSession
  readonly overlays: MobileOverlays
  readonly interaction: MobileGameInteraction
}

export interface MobileRuntime extends MobileRuntimeViews {
  readonly core: MobileRuntimeCore
  readonly rendering: MobileRuntimeRendering
  readonly playfield: MobilePlayfield
  readonly sceneMount: PanelMount
}

export type ReadMobileRuntime = () => MobileRuntime

export interface MobileEngineCallbacks {
  readonly command: SendOrder
  readonly pointer: MobilePointer['send']
  readonly refresh: () => void
  readonly pressBuilding: (buildingId: number) => void
  readonly lobbyChanged: LobbySetupOptions['onChange']
  readonly beginTransition: (previousMode: string) => void
  readonly highlightBuilding: (buildingId: number | null) => void
  readonly notify: (message: string) => void
}

export interface MobileViewCallbacks {
  readonly toggleBattleView: () => void
  readonly currentSheet: () => string
  readonly closeSheet: () => void
  readonly openSheet: (kind: string, title: string) => void
  readonly renderBattlePanel: () => void
  readonly controls: () => void
  readonly selectBattlePoint: (point: BattlePoint) => void
  readonly resetView: () => void
  readonly openBuildings: RecruitmentHallOptions['openBuildings']
}

export interface MobileRuntimeCallbacks
  extends MobileEngineCallbacks, MobileViewCallbacks {
  readonly resetGestures: () => void
  readonly syncScene: () => void
}
