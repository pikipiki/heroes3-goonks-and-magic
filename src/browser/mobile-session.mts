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

  const current: Parameters<typeof createMobileViewUpdate>[0]['current'] = () =>
    model.engine

  const shouldRestoreArmy: Parameters<
    typeof createMobileViewUpdate
  >[0]['shouldRestoreArmy'] = () => model.detailReturn === 'army'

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

  const currentMobileFinishUpdate: Parameters<
    typeof createMobileFinishUpdate
  >[0]['current'] = () => model.engine

  const landscape: Parameters<
    typeof createMobileFinishUpdate
  >[0]['landscape'] = () => rootSize.width >= rootSize.height

  const townPortraitEnabled: Parameters<
    typeof createMobileFinishUpdate
  >[0]['townPortraitEnabled'] = () => model.townPortraitEnabled

  const townWhole: Parameters<
    typeof createMobileFinishUpdate
  >[0]['townWhole'] = () => model.townWhole

  const refreshRecruitmentBatch: Parameters<
    typeof createMobileFinishUpdate
  >[0]['refreshRecruitmentBatch'] = () =>
    options.recruitmentBatch().update(model.engine)

  const followArmy: Parameters<
    typeof createMobileFinishUpdate
  >[0]['followArmy'] = (changedTurn) => options.armySheet().follow(changedTurn)

  const updateTownBuildings: Parameters<
    typeof createMobileFinishUpdate
  >[0]['updateTownBuildings'] = () => buildings().update(model.engine)

  const updateWeeklyRecruits: Parameters<
    typeof createMobileFinishUpdate
  >[0]['updateWeeklyRecruits'] = () =>
    mounted.weeklyRecruits.update(model.engine)

  const openBuildingMenu: Parameters<
    typeof createMobileFinishUpdate
  >[0]['openBuildingMenu'] = () => void buildings().open()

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

  const currentMobileStateUpdate: Parameters<
    typeof createMobileStateUpdate
  >[0]['current'] = () => model.engine

  const accept: Parameters<typeof createMobileStateUpdate>[0]['accept'] = (
    next,
  ) => {
    model.engine = next
  }

  const endBattleSession: Parameters<
    typeof createMobileStateUpdate
  >[0]['endBattleSession'] = () => {
    model.battleSession = false
  }

  const clearSelection: Parameters<
    typeof createMobileStateUpdate
  >[0]['clearSelection'] = () => {
    model.selectedPoint = null
  }

  const clearBattleMove: Parameters<
    typeof createMobileStateUpdate
  >[0]['clearBattleMove'] = () => {
    model.battleMove = false
  }

  const restoreArmyAfterDetail: Parameters<
    typeof createMobileStateUpdate
  >[0]['restoreArmyAfterDetail'] = () => {
    model.detailReturn = 'army'
  }

  const enterScreenMobileStateUpdate: Parameters<
    typeof createMobileStateUpdate
  >[0]['enterScreen'] = () => enterScreen(options)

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

  const getState: Parameters<
    typeof createTownBuildingMenu
  >[0]['getState'] = () => model.engine

  const canOpen: Parameters<typeof createTownBuildingMenu>[0]['canOpen'] = (
    route,
  ) => model.engine.mode === (route ? 'fort' : 'town') && !currentSheet()

  const command: Parameters<typeof createTownBuildingMenu>[0]['command'] = (
    order,
    buildingId,
  ) => engine.command(order, Number(buildingId))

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

  function ready(next: MobileEngineState): boolean {
    return (
      views.portraitTown.prepare(next, model.townPortraitEnabled) &&
      creaturePreviewsReady(next, creaturePreviews().rects)
    )
  }

  const heroTransition = createHeroTransition(update, {
    ready,
    longestWait: townOpeningWait,
  })

  const currentMode: Parameters<
    typeof watchMobileEngine
  >[0]['currentMode'] = () => model.engine.mode

  const warmTown: Parameters<typeof watchMobileEngine>[0]['warmTown'] = (
    next,
  ) => townBuildings.warm(next)

  const cancelTown: Parameters<typeof watchMobileEngine>[0]['cancelTown'] = (
    leaveGame,
  ) => townBuildings.cancel(leaveGame)

  const receiveState: Parameters<
    typeof watchMobileEngine
  >[0]['receiveState'] = (next, previousMode) =>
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
