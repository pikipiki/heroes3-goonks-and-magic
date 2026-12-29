import type { ArmySheet } from './army-sheet.mjs'
import type { MobileArtwork } from './mobile-artwork.types.mjs'
import type { MobileCombatPanel } from './mobile-combat-panel.types.mjs'
import type { MobileEngineControls } from './mobile-engine-controls.types.mjs'
import type { MobileGameViews } from './mobile-game-views.types.mjs'
import type { MobileMenus } from './mobile-menus.types.mjs'
import type { MountedMobileParts } from './mobile-mount-parts.types.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { MobileSession } from './mobile-session.types.mjs'
import type { MobileSheet } from './mobile-sheet.types.mjs'
import type { RecruitmentBatch } from './recruitment-batch.mjs'

export interface MobileOverlayOptions {
  readonly mounted: MountedMobileParts
  readonly model: MobileMountState
  readonly engine: MobileEngineControls
  readonly views: MobileGameViews
  readonly menus: MobileMenus
  readonly combatPanel: MobileCombatPanel
  readonly session: MobileSession
  readonly artwork: MobileArtwork
  readonly resetGestures: () => void
  readonly notify: (message: string) => void
}

export interface MobileOverlays {
  readonly sheet: MobileSheet
  readonly recruitmentBatch: RecruitmentBatch
  readonly armySheet: ArmySheet
}
