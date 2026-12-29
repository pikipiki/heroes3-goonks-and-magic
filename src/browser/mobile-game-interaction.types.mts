import type { MobileBattleDisplay } from './mobile-battle-display.types.mjs'
import type { SelectMobileBattlePoint } from './mobile-battle-selection.types.mjs'
import type { MobileCombatPanel } from './mobile-combat-panel.types.mjs'
import type {
  MobileEngineControls,
  MobileNativeInput,
} from './mobile-engine-controls.types.mjs'
import type { MobileGameViews } from './mobile-game-views.types.mjs'
import type { MobileMenus } from './mobile-menus.types.mjs'
import type { MountedMobileParts } from './mobile-mount-parts.types.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { MobileOverlays } from './mobile-overlays.types.mjs'
import type { MobileSession } from './mobile-session.types.mjs'

export interface MobileGameInteractionOptions {
  readonly mounted: MountedMobileParts
  readonly model: MobileMountState
  readonly engine: MobileEngineControls
  readonly input: MobileNativeInput
  readonly battleDisplay: MobileBattleDisplay
  readonly combatPanel: MobileCombatPanel
  readonly session: MobileSession
  readonly views: MobileGameViews
  readonly menus: MobileMenus
  readonly overlays: MobileOverlays
  readonly resetGestures: () => void
  readonly controls: () => void
  readonly showInspection: () => void
}

export interface MobileGameInteraction {
  readonly selectBattlePoint: SelectMobileBattlePoint
  readonly resetView: () => void
}
