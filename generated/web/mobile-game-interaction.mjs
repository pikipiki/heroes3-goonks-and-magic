import { battleCapabilities } from './battle-phase.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { createMobileBattleSelection } from './mobile-battle-selection.mjs'
import {
  bindMobileButtons,
  mobileBattleButtons,
} from './mobile-button-bindings.mjs'
import { limitZoom } from './scene-camera.mjs'
const ZOOM_FACTOR = 1.25
function bindTownView(options) {
  const { model, mounted, controls, resetGestures } = options
  const { sceneLabels } = mounted.scenery
  function changeTownView() {
    model.townWhole = !model.townWhole
    model.focus = null
    resetGestures()
    sceneLabels.labelTownZoom(model.townWhole)
    controls()
  }
  return changeTownView
}
function bindGameButtons(options, battle, resetView) {
  const {
    mounted,
    model,
    engine,
    input,
    session,
    views,
    menus,
    overlays,
    resetGestures,
    controls,
  } = options
  const { root, body } = mounted.shell
  const { panels } = mounted.scenery
  const { armySheet, sheet } = overlays
  const { heroMove, command } = engine
  const { onlineLobby, recruitment, marketplace, heroExchange } = menus
  const { dialogPresentation, weeklyRecruits } = mounted
  const current = () => model.engine
  const openTownBuildings = () => void session.townBuildings.open()
  const openMarketplace = () => marketplace.showMobile()
  const clearHeroFocus = () => {
    model.selectedPoint = null
    model.focus = null
    resetGestures()
  }
  const forgetMove = () => {
    heroMove.forget()
    model.selectedPoint = null
  }
  const zoomIn = () => {
    model.zoom = limitZoom(model.zoom * ZOOM_FACTOR)
  }
  const zoomOut = () => {
    model.zoom = limitZoom(model.zoom / ZOOM_FACTOR)
  }
  bindMobileButtons({
    root,
    body,
    navigation: panels.navigation,
    current,
    command,
    notify: input.notify,
    battle,
    sheet,
    recruitment,
    weeklyRecruits,
    heroEquipment: views.heroEquipment,
    lobby: onlineLobby,
    openArmy: armySheet.open,
    openTownBuildings,
    openMarketplace,
    openHeroExchange: heroExchange.showMobile,
    openCommander: dialogPresentation.show,
    clearHeroFocus,
    forgetMove,
    resetView,
    zoomIn,
    zoomOut,
    changeTownView: bindTownView(options),
    refreshControls: controls,
  })
}
function watchInputPreferences(options) {
  const { mounted, model, engine, overlays, controls, combatPanel } = options
  function openArmy() {
    engine.command(orderCodes.closeHero)
    overlays.armySheet.open()
  }
  function changeBattlePreference() {
    if (model.engine.mode === 'battle') {
      model.selectedPoint = null
      controls()
      combatPanel.render()
    }
  }
  function changeMapPreference() {
    engine.heroMove.forget()
    if (model.engine.mode === 'map') {
      model.selectedPoint = null
    }
  }
  mounted.shell.root.addEventListener('goonk-open-army', openArmy)
  window.addEventListener(
    'goonk-battle-click-preference',
    changeBattlePreference,
  )
  window.addEventListener('goonk-map-click-preference', changeMapPreference)
}
function createBattleSelection(options) {
  const { model, engine, input, battleDisplay, combatPanel, controls } = options
  const { director, cameraView } = battleDisplay
  const { command, combatOrders } = engine
  const { mobilePointer, notify } = input
  const currentMobileBattleSelection = () => model.engine
  const capabilities = () => battleCapabilities(combatOrders.effectiveBattle())
  const getPrevious = () => (model.battleMove ? model.selectedPoint : null)
  const setSelection = (point) => {
    model.selectedPoint = point
  }
  const setMoving = (moving) => {
    model.battleMove = moving
  }
  const spellPending = () => Boolean(combatOrders.pendingSpell())
  const confirm = (point) => director.confirm(model.engine, point)
  return createMobileBattleSelection({
    current: currentMobileBattleSelection,
    capabilities,
    getPrevious,
    setSelection,
    setMoving,
    spellPending,
    vertical: cameraView.verticalActive,
    confirm,
    pointer: mobilePointer.send,
    command,
    notify,
    renderPanel: combatPanel.render,
    renderControls: controls,
  })
}
export function bindMobileGameInteraction(options) {
  const {
    model,
    engine,
    input,
    battleDisplay,
    combatPanel,
    overlays,
    controls,
    showInspection,
  } = options
  const { director } = battleDisplay
  const { command, combatOrders } = engine
  const { mobilePointer, notify } = input
  function resetView() {
    model.zoom = 1
    model.focus = null
    options.resetGestures()
  }
  function choosePoint(point) {
    selectBattlePoint(point)
  }
  const battle = mobileBattleButtons({
    model,
    director,
    orders: combatOrders,
    picker: combatPanel,
    pointer: mobilePointer.send,
    command,
    notify,
    closeSheet: overlays.sheet.close,
    choosePoint,
    showInspection,
    refreshControls: controls,
  })
  bindGameButtons(options, battle, resetView)
  watchInputPreferences(options)
  const selectBattlePoint = createBattleSelection(options)
  return { selectBattlePoint, resetView }
}
