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

import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type {
  MobileSession,
  MobileSessionOptions,
} from './mobile-session.types.mjs'
import type { TownBuildingMenu } from './town-building-menu.mjs'

function updateViewsOf(options: MobileSessionOptions): () => void {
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

  function restoreArmy(): void {
    model.detailReturn = ''
    options.armySheet().open()
  }

  return createMobileViewUpdate({
    current: () => model.engine,
    currentSheet: options.currentSheet,
    beforeInspection,
    afterInspection,
    showInspection: options.showBattleInspection,
    shouldRestoreArmy: () => model.detailReturn === 'army',
    restoreArmy,
  })
}

function finishUpdateOf(
  options: MobileSessionOptions,
  buildings: () => TownBuildingMenu,
): (changedTurn: boolean, refresh: boolean) => void {
  const { mounted, model, engine, battleDisplay, menus } = options
  const { root, rootSize } = mounted.shell
  const { parts, panels, sceneLabels } = mounted.scenery
  const { overviewMount, townZoomMount } = panels
  const { newBuilding, construction } = engine

  function showConstructedTown(): void {
    model.townWhole = true
    model.townPortraitEnabled = true
    model.focus = null
  }

  return createMobileFinishUpdate({
    root,
    sceneHint: parts.sceneHint,
    overviewMount,
    townZoomMount,
    sceneLabels,
    current: () => model.engine,
    updateRecruitAmount: menus.recruitment.updateAmount,
    syncBattleView: battleDisplay.syncBattleView,
    renderBattlePanel: options.combatPanel.render,
    landscape: () => rootSize.width >= rootSize.height,
    townPortraitEnabled: () => model.townPortraitEnabled,
    townWhole: () => model.townWhole,
    refreshRecruitmentBatch: () =>
      options.recruitmentBatch().update(model.engine),
    refreshControls: options.controls,
    currentSheet: options.currentSheet,
    followArmy: (changedTurn) => options.armySheet().follow(changedTurn),
    updateTownBuildings: () => buildings().update(model.engine),
    updateWeeklyRecruits: () => mounted.weeklyRecruits.update(model.engine),
    openBuildingMenu: () => void buildings().open(),
    newBuilding,
    construction,
    showConstructedTown,
    closeSheet: options.closeSheet,
    notify: options.notify,
  })
}

function enterScreen(options: MobileSessionOptions): void {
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

function createSessionUpdate(
  options: MobileSessionOptions,
  buildings: () => TownBuildingMenu,
): MobileSession['update'] {
  const { mounted, model, engine, battleDisplay, menus } = options
  const { root } = mounted.shell
  const updateViews = updateViewsOf(options)
  const finish = finishUpdateOf(options, buildings)

  function publish(state: MobileEngineState): void {
    root.dataset.mode = state.mode
    window.goonkMobileState = state
  }

  return createMobileStateUpdate({
    current: () => model.engine,
    accept: (next) => {
      model.engine = next
    },
    hold: menus.holdsState,
    endBattleSession: () => {
      model.battleSession = false
    },
    settleRecruitment: menus.recruitment.settle,
    heroMove: engine.heroMove,
    clearSelection: () => {
      model.selectedPoint = null
    },
    clearBattleMove: () => {
      model.battleMove = false
    },
    command: engine.command,
    refreshBattleOrders: engine.combatOrders.update,
    publish,
    updateShell: menus.updateShell,
    restoreArmyAfterDetail: () => {
      model.detailReturn = 'army'
    },
    currentSheet: options.currentSheet,
    enterScreen: () => enterScreen(options),
    followActor: battleDisplay.followActor,
    syncScene: options.syncScene,
    updateViews,
    finish,
  })
}

export function createMobileSession(
  options: MobileSessionOptions,
): MobileSession {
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
  const townBuildings = createTownBuildingMenu({
    body: mounted.shell.body,
    getState: () => model.engine,
    asset: artwork.asset,
    canOpen: (route) =>
      model.engine.mode === (route ? 'fort' : 'town') && !currentSheet(),
    openSheet,
    closeSheet,
    command: (order, buildingId) => engine.command(order, Number(buildingId)),
    notify,
  })
  const heroTransition = createHeroTransition(update, {
    ready: (next) =>
      views.portraitTown.prepare(next, model.townPortraitEnabled) &&
      creaturePreviewsReady(next, creaturePreviews().rects),
  })
  watchMobileEngine({
    currentMode: () => model.engine.mode,
    warmTown: (next) => townBuildings.warm(next),
    cancelTown: (leaveGame) => townBuildings.cancel(leaveGame),
    receiveState: (next, previousMode) =>
      heroTransition.receive(next, previousMode),
  })
  requestMobileDisplay()

  return { update, townBuildings, heroTransition }
}
