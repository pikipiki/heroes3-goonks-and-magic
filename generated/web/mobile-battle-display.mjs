import { createBattleDirector } from './battle-director.mjs'
import { createBattleDualView } from './battle-dual-view.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import { resetVerticalBattle } from './battle-vertical.mjs'
import { forgetBattlePictures } from './engine/engine-pictures.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { getLanguage } from './i18n.mjs'
import { createMobileBattleCamera } from './mobile-battle-camera.mjs'
import { createDetailCamera } from './scene-camera.mjs'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
function createDisplayControls(options, cameraView, dualBattle) {
  const { root, rootSize, scene, model, viewControl, teamMount } = options
  function syncBattleView() {
    cameraView.syncVertical()
    dualBattle.sync()
    teamMount.toggle(model.engine.mode === 'battle')
    const orientedView = cameraView.orientedView()
    if (root.dataset.battleCamera !== orientedView) {
      root.dataset.battleCamera = orientedView
    }
    if (model.engine.mode !== 'battle') {
      viewControl.sync()
      return
    }
    viewControl.sync({
      portrait: rootSize.width < rootSize.height,
      vertical: cameraView.verticalActive(),
      view: cameraView.getView(),
      width: scene.clientWidth,
      height: scene.clientHeight,
      language: getLanguage(),
    })
  }
  function toggleBattleView() {
    const chosen = model.selectedPoint
    cameraView.toggleView()
    options.resetGestures()
    model.selectedPoint = chosen
    syncBattleView()
    options.renderPanel()
    options.renderControls()
  }
  function prepareBattle() {
    if (!model.battleSession) {
      resetVerticalBattle()
      cameraView.prepareBattle()
      forgetBattlePictures()
      options.command(orderCodes.endBattleOpening)
      model.battleCamera = null
      cameraView.resetView()
    }
    model.battleSession = true
  }
  return { syncBattleView, toggleBattleView, prepareBattle }
}
export function createMobileBattleDisplay(options) {
  const { root, rootSize, scene, model, sendOrder, effectiveBattle } = options
  const director = createBattleDirector()
  const cameraMotion = matchMedia(REDUCED_MOTION)
  const frameDetail = createDetailCamera()
  const cameraView = createMobileBattleCamera({
    root,
    rootSize,
    scene,
    getMode,
    sendOrder,
  })
  const dualBattle = createBattleDualView({
    root,
    scene,
    getState: effectiveBattle,
    getView,
    onFocus,
  })
  const controls = createDisplayControls(options, cameraView, dualBattle)
  function getMode() {
    return model.engine.mode
  }
  function getView() {
    return cameraView.verticalActive() ? 'vertical' : cameraView.orientedView()
  }
  function onFocus(point, unit) {
    if (options.sheetOpen()) {
      return
    }
    const target = unit ? { x: unit.x, y: unit.y } : point
    options.selectPoint(target)
    if (!dualBattle.active) {
      const frame = model.selectedPoint || target
      director.explore(frame)
      model.focus = frame
      model.battleCamera = { ...frame }
    }
  }
  function followActor() {
    model.selectedPoint = null
    model.battleMove = false
    const actor = battleGuidance(model.engine).actor
    if (actor) {
      model.focus = model.engine.focus || actor
      model.battleCamera = { ...model.focus }
    }
  }
  function updateTracking() {
    const tracking = director.frame(model.engine, model.selectedPoint)
    cameraView.syncVertical()
    dualBattle.sync()
    return tracking
  }
  function reducedMotion() {
    return cameraMotion.matches
  }
  return {
    director,
    frameDetail,
    cameraView,
    dualBattle,
    reducedMotion,
    followActor,
    updateTracking,
    ...controls,
  }
}
