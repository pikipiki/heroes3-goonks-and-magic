import type { ArmySheet } from './army-sheet.mjs'
import type { HeroTransition } from './hero-transition.mjs'
import type { MobileArtwork } from './mobile-artwork.types.mjs'
import type { MobileBattleDisplay } from './mobile-battle-display.types.mjs'
import type { MobileCombatPanel } from './mobile-combat-panel.types.mjs'
import type { MobileEngineControls } from './mobile-engine-controls.types.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type { MobileGameViews } from './mobile-game-views.types.mjs'
import type { MobileMenus } from './mobile-menus.types.mjs'
import type { MountedMobileParts } from './mobile-mount-parts.types.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { UpdateMobileState } from './mobile-state-update.types.mjs'
import type { RecruitmentBatch } from './recruitment-batch.mjs'
import type { TownBuildingMenu } from './town-building-menu.mjs'

export interface MobileSessionOptions {
  readonly mounted: MountedMobileParts
  readonly model: MobileMountState
  readonly engine: MobileEngineControls
  readonly battleDisplay: MobileBattleDisplay
  readonly combatPanel: MobileCombatPanel
  readonly views: MobileGameViews
  readonly menus: MobileMenus
  readonly artwork: Pick<MobileArtwork, 'asset'>
  readonly currentSheet: () => string
  readonly openSheet: (kind: string, title: string) => void
  readonly closeSheet: () => void
  readonly syncScene: () => void
  readonly controls: () => void
  readonly notify: (message: string) => void
  readonly showBattleInspection: (refresh: boolean) => void
  readonly armySheet: () => ArmySheet
  readonly recruitmentBatch: () => RecruitmentBatch
}

export interface MobileSession {
  readonly update: UpdateMobileState
  readonly townBuildings: TownBuildingMenu
  readonly heroTransition: HeroTransition<MobileEngineState>
}
