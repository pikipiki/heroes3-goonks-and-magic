import { creaturePreviews } from './engine/engine-pictures.mjs'
import {
  createHeroTransition,
  creaturePreviewsReady,
} from './hero-transition.mjs'
import {
  requestMobileDisplay,
  watchMobileEngine,
} from './mobile-engine-events.mjs'
import {
  createMobileFinishUpdate,
  createMobileViewUpdate,
} from './mobile-screen-presentations.mjs'
import { createMobileStateUpdate } from './mobile-state-update.mjs'
import { createTownBuildingMenu } from './town-building-menu.mjs'
import { townOpeningWait } from './town-relief.mjs'
function updateViewsOf(options) {
  const { mounted, model, views, menus } = options
  const { battleResult, dialogPresentation } = mounted
  const beforeInspection = [
    battleResult,
    dialogPresentation,
    views.tavern,
    views.townServices,
    views.caveBuilder,
  ]
  const afterInspection = [
    views.creatureView,
    views.spellbook,
    views.mageGuild,
    views.heroEquipment,
    views.troopActions,
    views.armyUpgrades,
    views.mithrilEnhancements,
    menus.heroExchange,
    views.campaignSetup,
    menus.marketplace,
    menus.onlineLogin,
    menus.onlineLobby,
  ]
  function restoreArmy() {
    model.detailReturn = ''
    options.armySheet().open()
  }
  const current = () => model.engine
  const shouldRestoreArmy = () => model.detailReturn === 'army'
  return createMobileViewUpdate({
    current,
    currentSheet: options.currentSheet,
    beforeInspection,
    afterInspection,
    showInspection: options.showBattleInspection,
    shouldRestoreArmy,
    restoreArmy,
  })
}
function finishUpdateOf(options, buildings) {
  const { mounted, model, engine, battleDisplay, menus } = options
  const { root, rootSize } = mounted.shell
  const { parts, panels, sceneLabels } = mounted.scenery
  const { overviewMount, townZoomMount } = panels
  const { newBuilding, construction } = engine
  function showConstructedTown() {
    model.townWhole = true
    model.townPortraitEnabled = true
    model.focus = null
  }
  const currentMobileFinishUpdate = () => model.engine
  const landscape = () => rootSize.width >= rootSize.height
  const townPortraitEnabled = () => model.townPortraitEnabled
  const townWhole = () => model.townWhole
  const refreshRecruitmentBatch = () =>
    options.recruitmentBatch().update(model.engine)
  const followArmy = (changedTurn) => options.armySheet().follow(changedTurn)
  const updateTownBuildings = () => buildings().update(model.engine)
  const updateWeeklyRecruits = () => mounted.weeklyRecruits.update(model.engine)
  const openBuildingMenu = () => void buildings().open()
  return createMobileFinishUpdate({
    root,
    sceneHint: parts.sceneHint,
    overviewMount,
    townZoomMount,
    sceneLabels,
    current: currentMobileFinishUpdate,
    updateRecruitAmount: menus.recruitment.updateAmount,
    syncBattleView: battleDisplay.syncBattleView,
    renderBattlePanel: options.combatPanel.render,
    landscape,
    townPortraitEnabled,
    townWhole,
    refreshRecruitmentBatch,
    refreshControls: options.controls,
    currentSheet: options.currentSheet,
    followArmy,
    updateTownBuildings,
    updateWeeklyRecruits,
    openBuildingMenu,
    newBuilding,
    construction,
    showConstructedTown,
    closeSheet: options.closeSheet,
    notify: options.notify,
  })
}
function enterScreen(options) {
  const { combatPanel, model, battleDisplay } = options
  combatPanel.clearPicker()
  const mode = model.engine.mode
  if (mode === 'battle') {
    battleDisplay.prepareBattle()
  }
  if (mode === 'town') {
    model.townWhole = true
  }
  model.selectedPoint = null
  model.zoom = 1
  model.focus = null
  if (options.currentSheet()) {
    options.closeSheet()
  }
}
function createSessionUpdate(options, buildings) {
  const { mounted, model, engine, battleDisplay, menus } = options
  const { root } = mounted.shell
  const updateViews = updateViewsOf(options)
  const finish = finishUpdateOf(options, buildings)
  function publish(state) {
    root.dataset.mode = state.mode
    window.goonkMobileState = state
  }
  const currentMobileStateUpdate = () => model.engine
  const accept = (next) => {
    model.engine = next
  }
  const endBattleSession = () => {
    model.battleSession = false
  }
  const clearSelection = () => {
    model.selectedPoint = null
  }
  const clearBattleMove = () => {
    model.battleMove = false
  }
  const restoreArmyAfterDetail = () => {
    model.detailReturn = 'army'
  }
  const enterScreenMobileStateUpdate = () => enterScreen(options)
  return createMobileStateUpdate({
    current: currentMobileStateUpdate,
    accept,
    hold: menus.holdsState,
    endBattleSession,
    settleRecruitment: menus.recruitment.settle,
    heroMove: engine.heroMove,
    clearSelection,
    clearBattleMove,
    command: engine.command,
    refreshBattleOrders: engine.combatOrders.update,
    publish,
    updateShell: menus.updateShell,
    restoreArmyAfterDetail,
    currentSheet: options.currentSheet,
    enterScreen: enterScreenMobileStateUpdate,
    followActor: battleDisplay.followActor,
    syncScene: options.syncScene,
    updateViews,
    finish,
  })
}
export function createMobileSession(options) {
  const {
    mounted,
    model,
    engine,
    views,
    artwork,
    openSheet,
    closeSheet,
    notify,
    currentSheet,
  } = options
  const update = createSessionUpdate(options, () => townBuildings)
  const getState = () => model.engine
  const canOpen = (route) =>
    model.engine.mode === (route ? 'fort' : 'town') && !currentSheet()
  const command = (order, buildingId) =>
    engine.command(order, Number(buildingId))
  const townBuildings = createTownBuildingMenu({
    body: mounted.shell.body,
    getState,
    asset: artwork.asset,
    canOpen,
    openSheet,
    closeSheet,
    command,
    notify,
  })
  function ready(next) {
    return (
      views.portraitTown.prepare(next, model.townPortraitEnabled) &&
      creaturePreviewsReady(next, creaturePreviews().rects)
    )
  }
  const heroTransition = createHeroTransition(update, {
    ready,
    longestWait: townOpeningWait,
  })
  const currentMode = () => model.engine.mode
  const warmTown = (next) => townBuildings.warm(next)
  const cancelTown = (leaveGame) => townBuildings.cancel(leaveGame)
  const receiveState = (next, previousMode) =>
    heroTransition.receive(next, previousMode)
  watchMobileEngine({
    currentMode,
    warmTown,
    cancelTown,
    receiveState,
  })
  requestMobileDisplay()
  return { update, townBuildings, heroTransition }
}
