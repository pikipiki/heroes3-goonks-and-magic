import type { createArmyUpgrades } from './army-upgrades.mjs'
import type { createCampaignCatalogue } from './campaign-catalogue.mjs'
import type { createCampaignSetup } from './campaign-setup.mjs'
import type { createCaveBuilder } from './cave-builder.mjs'
import type { createCreaturePresentation } from './creature-presentation.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { createHeroEquipment } from './hero-equipment.mjs'
import type { createMageGuild } from './mage-guild.mjs'
import type { createMithrilEnhancements } from './mithril-enhancements.mjs'
import type { MobileArtwork } from './mobile-artwork.types.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type { MobilePointer } from './mobile-pointer.types.mjs'
import type { createMobileTavern } from './mobile-tavern.mjs'
import type { RecruitmentHallOptions } from './recruitment-hall.types.mjs'
import type { createSavedGames } from './saved-games.mjs'
import type { createMobileSpellbook } from './spellbook.mjs'
import type { createTownPortrait } from './town-portrait.mjs'
import type { createNativeFort } from './town-recruitment.mjs'
import type { createTownServices } from './town-services.mjs'
import type { createTroopActions } from './troop-actions.mjs'

export interface MobileGameViewOptions extends MobileArtwork {
  readonly root: HTMLElement
  readonly menu: HTMLElement
  readonly scene: HTMLCanvasElement
  readonly command: SendOrder
  readonly pointer: MobilePointer['send']
  readonly current: () => MobileEngineState
  readonly controls: () => void
  readonly notify: (message: string) => void
  readonly resetView: () => void
  readonly openBuildings: RecruitmentHallOptions['openBuildings']
}

export interface MobileCreatureViews {
  readonly townServices: ReturnType<typeof createTownServices>
  readonly caveBuilder: ReturnType<typeof createCaveBuilder>
  readonly creatureView: ReturnType<typeof createCreaturePresentation>
  readonly spellbook: ReturnType<typeof createMobileSpellbook>
  readonly mageGuild: ReturnType<typeof createMageGuild>
}

export interface MobileMenuViews {
  readonly campaignCatalogue: ReturnType<typeof createCampaignCatalogue>
  readonly savedGames: ReturnType<typeof createSavedGames>
  readonly campaignSetup: ReturnType<typeof createCampaignSetup>
}

export interface MobileHeroViews {
  readonly troopActions: ReturnType<typeof createTroopActions>
  readonly armyUpgrades: ReturnType<typeof createArmyUpgrades>
  readonly heroEquipment: ReturnType<typeof createHeroEquipment>
  readonly mithrilEnhancements: ReturnType<typeof createMithrilEnhancements>
}

export interface MobileGameViews
  extends MobileCreatureViews, MobileMenuViews, MobileHeroViews {
  readonly tavern: ReturnType<typeof createMobileTavern>
  readonly nativeFort: ReturnType<typeof createNativeFort>
  readonly portraitTown: ReturnType<typeof createTownPortrait>
}
