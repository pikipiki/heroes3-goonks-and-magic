import { sendOrder } from './engine/engine-gate.mjs'
import { createMobileArtwork } from './mobile-artwork.mjs'
import { createMobileBattleDisplay } from './mobile-battle-display.mjs'
import {
  createMobileBattleInspection,
  createMobileCombatPanel,
} from './mobile-combat-panel.mjs'
import {
  createMobileEngineControls,
  createMobileNativeInput,
} from './mobile-engine-controls.mjs'
import { createMobileGameViews } from './mobile-game-views.mjs'
import { mountMobileParts } from './mobile-mount-parts.mjs'
import { createMobileSceneRenderer } from './mobile-scene-renderer.mjs'

import type { MobileMountState } from './mobile-mount-state.types.mjs'
import type {
  MobileBattleRendering,
  MobileRuntimeCallbacks,
  MobileRuntimeCore,
  MobileRuntimeRendering,
} from './mobile-runtime.types.mjs'
import type { MobileSceneRenderer } from './mobile-scene-renderer.types.mjs'

export function mountMobileCore(
  model: MobileMountState,
  callbacks: MobileRuntimeCallbacks,
): MobileRuntimeCore {
  const mounted = mountMobileParts(callbacks)
  const { root } = mounted.shell
  const { parts, panels } = mounted.scenery
  const engine = createMobileEngineControls({
    root,
    model,
    home: mounted.home,
    highlightBuilding: callbacks.highlightBuilding,
    beginTransition: callbacks.beginTransition,
    currentSheet: callbacks.currentSheet,
    closeSheet: callbacks.closeSheet,
    renderBattlePanel: callbacks.renderBattlePanel,
    renderControls: callbacks.controls,
    notify: callbacks.notify,
  })
  const input = createMobileNativeInput({
    root,
    toast: parts.toast,
    toastMount: panels.toastMount,
    model,
    currentSheet: callbacks.currentSheet,
    refreshCombatOrders: engine.combatOrders.update,
  })

  return { model, mounted, engine, input }
}

function createBattleInspection(
  core: MobileRuntimeCore,
  artwork: MobileBattleRendering['artwork'],
  callbacks: MobileRuntimeCallbacks,
): MobileBattleRendering['showBattleInspection'] {
  const { model, mounted } = core
  const { body } = mounted.shell

  const currentMobileBattleInspection: Parameters<
    typeof createMobileBattleInspection
  >[0]['current'] = () => model.engine

  return createMobileBattleInspection({
    body,
    current: currentMobileBattleInspection,
    portraitSource: artwork.portraitSource,
    openSheet: callbacks.openSheet,
  })
}

function createBattleRendering(
  core: MobileRuntimeCore,
  callbacks: MobileRuntimeCallbacks,
): MobileBattleRendering {
  const { mounted, model, input, engine } = core
  const { root, rootSize } = mounted.shell
  const { battleViewControl, panels, surfaces } = mounted.scenery
  const { command, combatOrders } = engine
  const { effectiveBattle, pendingAuto, pendingSpell } = combatOrders
  const { send: pointer } = input.mobilePointer

  const sheetOpen: Parameters<
    typeof createMobileBattleDisplay
  >[0]['sheetOpen'] = () => Boolean(callbacks.currentSheet())

  const battleDisplay = createMobileBattleDisplay({
    root,
    rootSize,
    scene: surfaces.scene,
    model,
    viewControl: battleViewControl,
    teamMount: panels.teamMount,
    sendOrder,
    command,
    effectiveBattle,
    sheetOpen,
    selectPoint: callbacks.selectBattlePoint,
    resetGestures: callbacks.resetGestures,
    renderPanel: callbacks.renderBattlePanel,
    renderControls: callbacks.controls,
  })
  const artwork = createMobileArtwork()

  const landscape: Parameters<
    typeof createMobileCombatPanel
  >[0]['landscape'] = () => rootSize.width > rootSize.height

  const current: Parameters<
    typeof createMobileCombatPanel
  >[0]['current'] = () => model.engine

  const selected: Parameters<
    typeof createMobileCombatPanel
  >[0]['selected'] = () => model.selectedPoint

  const select: Parameters<typeof createMobileCombatPanel>[0]['select'] = (
    point,
  ) => {
    model.selectedPoint = point
  }

  const focus: Parameters<typeof createMobileCombatPanel>[0]['focus'] = (
    point,
  ) => {
    model.focus = point
  }

  const moving: Parameters<typeof createMobileCombatPanel>[0]['moving'] = () =>
    model.battleMove

  const clearMovement: Parameters<
    typeof createMobileCombatPanel
  >[0]['clearMovement'] = () => {
    model.battleMove = false
  }

  const combatPanel = createMobileCombatPanel({
    root,
    navigation: panels.navigation,
    panel: panels.battlePanel,
    selection: panels.battleSelection,
    panelMount: panels.battlePanelMount,
    panelView: mounted.battlePanelView,
    landscape,
    current,
    effective: effectiveBattle,
    selected,
    select,
    focus,
    moving,
    clearMovement,
    pointer,
    pendingAuto,
    pendingSpell,
    refreshControls: callbacks.controls,
  })

  const showBattleInspection = createBattleInspection(core, artwork, callbacks)

  return { battleDisplay, artwork, combatPanel, showBattleInspection }
}

function createRenderer(
  core: MobileRuntimeCore,
  battleDisplay: MobileBattleRendering['battleDisplay'],
  town: MobileRuntimeRendering['views']['portraitTown'],
): MobileSceneRenderer {
  const { mounted, model, engine } = core
  const { root, rootSize } = mounted.shell
  const { surfaces, sceneSize, panels } = mounted.scenery
  const {
    cameraView,
    director,
    frameDetail,
    dualBattle,
    reducedMotion,
    syncBattleView,
  } = battleDisplay

  const currentMobileSceneRenderer: Parameters<
    typeof createMobileSceneRenderer
  >[0]['current'] = () => model.engine

  const camera: Parameters<
    typeof createMobileSceneRenderer
  >[0]['camera'] = () => model.battleCamera

  const setCamera: Parameters<
    typeof createMobileSceneRenderer
  >[0]['setCamera'] = (point) => {
    model.battleCamera = point
  }

  const focusMobileSceneRenderer: Parameters<
    typeof createMobileSceneRenderer
  >[0]['focus'] = () => model.focus

  const zoom: Parameters<typeof createMobileSceneRenderer>[0]['zoom'] = () =>
    model.zoom

  const landscapeMobileSceneRenderer: Parameters<
    typeof createMobileSceneRenderer
  >[0]['landscape'] = () => rootSize.width > rootSize.height

  const townWhole: Parameters<
    typeof createMobileSceneRenderer
  >[0]['townWhole'] = () => model.townWhole

  const townPortraitEnabled: Parameters<
    typeof createMobileSceneRenderer
  >[0]['townPortraitEnabled'] = () => model.townPortraitEnabled

  const selectedMobileSceneRenderer: Parameters<
    typeof createMobileSceneRenderer
  >[0]['selected'] = () => model.selectedPoint

  const isMoving: Parameters<
    typeof createMobileSceneRenderer
  >[0]['isMoving'] = () => model.battleMove

  return createMobileSceneRenderer({
    ...surfaces,
    root,
    overviewMount: panels.overviewMount,
    size: sceneSize,
    frameDetail,
    director,
    cameraView,
    dualBattle,
    town,
    current: currentMobileSceneRenderer,
    effectiveBattle: engine.combatOrders.effectiveBattle,
    camera,
    setCamera,
    focus: focusMobileSceneRenderer,
    zoom,
    landscape: landscapeMobileSceneRenderer,
    still: reducedMotion,
    townWhole,
    townPortraitEnabled,
    selected: selectedMobileSceneRenderer,
    isMoving,
    syncBattleView,
  })
}

export function mountMobileRendering(
  core: MobileRuntimeCore,
  callbacks: MobileRuntimeCallbacks,
): MobileRuntimeRendering {
  const { mounted, input, engine, model } = core
  const { root } = mounted.shell
  const { panels, surfaces } = mounted.scenery
  const battle = createBattleRendering(core, callbacks)

  const currentMobileGameViews: Parameters<
    typeof createMobileGameViews
  >[0]['current'] = () => model.engine

  const views = createMobileGameViews({
    ...battle.artwork,
    root,
    menu: panels.menu,
    scene: surfaces.scene,
    command: engine.command,
    pointer: input.mobilePointer.send,
    current: currentMobileGameViews,
    controls: callbacks.controls,
    notify: input.notify,
    resetView: callbacks.resetView,
    openBuildings: callbacks.openBuildings,
  })
  const renderer = createRenderer(
    core,
    battle.battleDisplay,
    views.portraitTown,
  )

  return { ...battle, views, renderer }
}
