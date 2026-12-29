import type { createHeroExchange } from './hero-exchange.mjs'
import type { createMarketplace } from './marketplace.mjs'
import type { MobileArtwork } from './mobile-artwork.types.mjs'
import type { MobileCombatPanel } from './mobile-combat-panel.types.mjs'
import type { MobileEngineControls } from './mobile-engine-controls.types.mjs'
import type { MobileStateGate } from './mobile-engine-events.types.mjs'
import type { MobileGameViews } from './mobile-game-views.types.mjs'
import type { MountedMobileParts } from './mobile-mount-parts.types.mjs'
import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type { MobileRecruitment } from './mobile-recruitment.types.mjs'
import type { createOnlineLobby } from './online-lobby.mjs'
import type { createOnlineLogin } from './online-login.mjs'
import type { watchHeroMovement } from './hero-movement.mjs'

export interface MobileMenuOptions {
  readonly mounted: MountedMobileParts
  readonly model: MobileMountState
  readonly engine: MobileEngineControls
  readonly combatPanel: MobileCombatPanel
  readonly views: Pick<MobileGameViews, 'campaignCatalogue' | 'savedGames'>
  readonly artwork: Pick<MobileArtwork, 'portrait'>
  readonly release: string
  readonly currentSheet: () => string
  readonly controls: () => void
  readonly syncScene: () => void
  readonly notify: (message: string, duration?: number) => void
}

export interface MobileAuxiliaryViews {
  readonly heroExchange: ReturnType<typeof createHeroExchange>
  readonly onlineLogin: ReturnType<typeof createOnlineLogin>
  readonly onlineLobby: ReturnType<typeof createOnlineLobby>
  readonly paintHeroMovement: ReturnType<typeof watchHeroMovement>
}

export interface MobileMenus extends MobileAuxiliaryViews {
  readonly marketplace: ReturnType<typeof createMarketplace>
  readonly holdsState: MobileStateGate
  readonly recruitment: MobileRecruitment
  readonly updateShell: () => void
  readonly updateControls: () => void
}
