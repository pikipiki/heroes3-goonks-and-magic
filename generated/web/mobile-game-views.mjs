import { createArmyUpgrades } from './army-upgrades.mjs'
import { createCampaignCatalogue } from './campaign-catalogue.mjs'
import { createCampaignSetup } from './campaign-setup.mjs'
import { createCaveBuilder } from './cave-builder.mjs'
import { createCreaturePresentation } from './creature-presentation.mjs'
import { createHeroEquipment } from './hero-equipment.mjs'
import { createMageGuild } from './mage-guild.mjs'
import { createMithrilEnhancements } from './mithril-enhancements.mjs'
import { createMobileTavern } from './mobile-tavern.mjs'
import { deleteSoloAutosave } from './runtime-scheduling.mjs'
import { createSavedGames } from './saved-games.mjs'
import { createMobileSpellbook } from './spellbook.mjs'
import { createTownPortrait } from './town-portrait.mjs'
import { createNativeFort } from './town-recruitment.mjs'
import { createTownServices } from './town-services.mjs'
import { createTroopActions } from './troop-actions.mjs'
function createCreatureViews(options) {
  const { root, command, pointer, asset, openBuildings, resetView } = options
  const townServices = createTownServices({ root, command })
  const caveBuilder = createCaveBuilder({ root, command })
  const creatureView = createCreaturePresentation({
    root,
    command,
    pointer,
    openBuildings,
  })
  const spellbook = createMobileSpellbook({ root, command })
  const mageGuild = createMageGuild({
    root,
    command,
    pointer,
    asset,
    resetView,
  })
  return { townServices, caveBuilder, creatureView, spellbook, mageGuild }
}
function createMenuViews(options) {
  const { root, menu, command } = options
  const campaignCatalogue = createCampaignCatalogue(menu, command)
  const savedGames = createSavedGames({
    root,
    menu,
    send: command,
    deleteAutosave: removeAutosave,
  })
  const campaignSetup = createCampaignSetup({ root, command })
  function removeAutosave() {
    return deleteSoloAutosave(window.Module)
  }
  return { campaignCatalogue, savedGames, campaignSetup }
}
function createHeroViews(options) {
  const { root, command, portrait, portraitSource, notify, controls } = options
  const troopActions = createTroopActions({
    root,
    command,
    onLeave: showDeployment,
  })
  const armyUpgrades = createArmyUpgrades({ root, command, portraitSource })
  const heroEquipment = createHeroEquipment({
    root,
    command,
    onUpgradeAll: openUpgrades,
    onViewChange: controls,
    portrait,
    portraitSource,
    notify,
    onManage: manageTroops,
  })
  const mithrilEnhancements = createMithrilEnhancements({ root, command })
  function showDeployment(slot) {
    heroEquipment.showDeployment(slot)
  }
  function openUpgrades(army) {
    armyUpgrades.show(army)
  }
  function manageTroops(army, slot) {
    troopActions.show(army, slot)
  }
  return { troopActions, armyUpgrades, heroEquipment, mithrilEnhancements }
}
export function createMobileGameViews(options) {
  const { root, scene, command, pointer, asset, current } = options
  const creature = createCreatureViews(options)
  const menus = createMenuViews(options)
  const heroes = createHeroViews(options)
  const tavern = createMobileTavern({ root, command, pointer })
  const nativeFort = createNativeFort({ root, getState: current, pointer })
  const portraitTown = createTownPortrait({
    root,
    scene,
    asset,
    command,
    getState: current,
  })
  return { ...creature, ...menus, ...heroes, tavern, nativeFort, portraitTown }
}
