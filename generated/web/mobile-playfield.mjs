import { nativeBattleClose } from './battle-scene.mjs'
import { connectOverviewControls } from './map-overview-controls.mjs'
import { createMobileSceneActions } from './mobile-scene-actions.mjs'
import { startMobileSceneFrames } from './mobile-scene-frame.mjs'
import { connectMobileSceneInput } from './mobile-scene-input.mjs'
import { bindMobileViewportLifecycle } from './mobile-viewport-lifecycle.mjs'
import { required } from './required-value.mjs'
import { limitZoom } from './scene-camera.mjs'
const INSPECT_SCENE = 2
const RECENTER_MAP = 5
function mountSceneActions(options) {
  const { model, scenery, renderer, battleDisplay, engine, input } = options
  const { scene } = scenery.surfaces
  const { cameraView, dualBattle, director } = battleDisplay
  const { mobilePointer, mapPan } = input
  const current = () => model.engine
  const getVertical = () =>
    cameraView.verticalActive() ? cameraView.getGeometry() : null
  const getFocus = () => model.focus
  const getSelected = () => model.selectedPoint
  const select = (point) => {
    model.selectedPoint = point
  }
  const focus = (point) => {
    model.focus = point
  }
  const exploreBattle = (point) => {
    model.battleCamera = { ...point }
    director.explore(point)
  }
  const townWhole = () => model.townWhole
  const dualBattleActive = () => dualBattle.active
  const closeBattle = () =>
    nativeBattleClose(
      scene.clientWidth,
      scene.clientHeight,
      cameraView.orientedView(),
    )
  return createMobileSceneActions({
    current,
    getLayout: renderer.getLayout,
    getVertical,
    getFocus,
    getSelected,
    select,
    focus,
    exploreBattle,
    townWhole,
    dualBattle: dualBattleActive,
    closeBattle,
    panMap: mapPan.add,
    battleTap: options.selectBattlePoint,
    building: engine.newBuilding,
    heroMove: engine.heroMove,
    pointer: mobilePointer,
    command: engine.command,
  })
}
function mountOverview(options) {
  const { model, scenery, renderer, input } = options
  const { overview } = scenery.surfaces
  const { mobilePointer, mapPan } = input
  const getState = () => model.engine
  const onCenter = (point) => {
    mapPan.cancel()
    model.focus = null
    model.selectedPoint = null
    mobilePointer.send(point, RECENTER_MAP)
  }
  const onInspect = (point) => mobilePointer.send(point, INSPECT_SCENE)
  const onTownFocus = (point) => {
    model.townWhole = false
    model.focus = point
  }
  connectOverviewControls({
    overview,
    getState,
    getLayout: renderer.getLayout,
    onCenter,
    onInspect,
    onTownFocus,
  })
}
function mountSceneInput(options) {
  const { model, scenery, renderer, battleDisplay } = options
  const { scene } = scenery.surfaces
  const { cameraView, dualBattle } = battleDisplay
  function blocksBattleTouch() {
    const splitBattle = model.engine.mode === 'battle' && dualBattle.active
    return splitBattle && model.engine.battleCamera?.active
  }
  const sceneActions = mountSceneActions(options)
  const inBattle = () => model.engine.mode === 'battle'
  const onPinch = (distance, previous) => {
    model.zoom = limitZoom((model.zoom * distance) / previous)
  }
  const gestures = connectMobileSceneInput({
    scene,
    getPaintedGeometry: renderer.getPaintedGeometry,
    isPainted: renderer.isPainted,
    verticalActive: cameraView.verticalActive,
    paintPortrait: renderer.paintPortrait,
    inBattle,
    blocksBattleTouch,
    onPinch,
    onDrag: sceneActions.drag,
    onTap: sceneActions.tapScene,
    onLost: options.resetGestures,
  })
  mountOverview(options)
  return gestures
}
function mountFrames(options) {
  const { shell, scenery, model, renderer, battleDisplay, layers } = options
  const { scene, original, context } = scenery.surfaces
  const getWindowToken = () => model.engine.windowToken
  const inBattleStartMobileSceneFrames = () => model.engine.mode === 'battle'
  const labelCenter = () => scenery.sceneLabels.labelCenter(model.engine)
  startMobileSceneFrames({
    ...layers,
    root: shell.root,
    scene,
    original,
    context,
    size: scenery.sceneSize,
    getWindowToken,
    inBattle: inBattleStartMobileSceneFrames,
    updateBattleTracking: battleDisplay.updateTracking,
    releaseScene: renderer.release,
    portraitTown: renderer.paintTown,
    labelCenter,
    verticalBattle: battleDisplay.cameraView.verticalActive,
    portraitBattle: renderer.paintPortraitFrame,
    clearLayout: renderer.clearLayout,
    fitLayout: renderer.fitLayout,
    paintOverview: renderer.paintOverview,
    setPaintedGeometry: renderer.setPaintedGeometry,
    paintBattle: renderer.paintBattle,
  })
}
function mountViewport(options) {
  const { shell, scenery, model, input } = options
  const { root, viewportAnchor, rootSize } = shell
  const { scene } = scenery.surfaces
  const topBar = required(root.querySelector('.mobile-top'), 'mobile top bar')
  function captureBattleSelection() {
    if (model.engine.mode === 'battle') {
      options.syncBattleSelection()
    }
    return model.engine.mode === 'battle' ? model.selectedPoint : null
  }
  function restoreBattleSelection(selected) {
    model.selectedPoint = selected
    model.focus =
      model.engine.mode === 'battle' ? selected || model.battleCamera : null
  }
  function recoverScene() {
    viewportAnchor.update()
    scenery.sceneSize.release(scene)
  }
  bindMobileViewportLifecycle({
    root,
    topBar,
    scene,
    battlePanel: scenery.panels.battlePanel,
    rootSize,
    resetGestures: options.resetGestures,
    cancelTouches: input.touches.cancel,
    recoverScene,
    renderControls: options.renderControls,
    captureBattleSelection,
    restoreBattleSelection,
  })
}
export function mountMobilePlayfield(options) {
  const gestures = mountSceneInput(options)
  mountFrames(options)
  mountViewport(options)
  return gestures
}
