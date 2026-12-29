import { nativeBattleClose } from './battle-scene.mjs'
import { connectOverviewControls } from './map-overview-controls.mjs'
import { createMobileSceneActions } from './mobile-scene-actions.mjs'
import { startMobileSceneFrames } from './mobile-scene-frame.mjs'
import { connectMobileSceneInput } from './mobile-scene-input.mjs'
import { bindMobileViewportLifecycle } from './mobile-viewport-lifecycle.mjs'
import { required } from './required-value.mjs'
import { limitZoom } from './scene-camera.mjs'

import type { BattlePoint } from './battle-state.mjs'
import type {
  MobilePlayfield,
  MobilePlayfieldOptions,
} from './mobile-playfield.types.mjs'

const INSPECT_SCENE = 2
const RECENTER_MAP = 5

function mountSceneActions(
  options: MobilePlayfieldOptions,
): ReturnType<typeof createMobileSceneActions> {
  const { model, scenery, renderer, battleDisplay, engine, input } = options
  const { scene } = scenery.surfaces
  const { cameraView, dualBattle, director } = battleDisplay
  const { mobilePointer, mapPan } = input

  const current: Parameters<
    typeof createMobileSceneActions
  >[0]['current'] = () => model.engine

  const getVertical: Parameters<
    typeof createMobileSceneActions
  >[0]['getVertical'] = () =>
    cameraView.verticalActive() ? cameraView.getGeometry() : null

  const getFocus: Parameters<
    typeof createMobileSceneActions
  >[0]['getFocus'] = () => model.focus

  const getSelected: Parameters<
    typeof createMobileSceneActions
  >[0]['getSelected'] = () => model.selectedPoint

  const select: Parameters<typeof createMobileSceneActions>[0]['select'] = (
    point,
  ) => {
    model.selectedPoint = point
  }

  const focus: Parameters<typeof createMobileSceneActions>[0]['focus'] = (
    point,
  ) => {
    model.focus = point
  }

  const exploreBattle: Parameters<
    typeof createMobileSceneActions
  >[0]['exploreBattle'] = (point) => {
    model.battleCamera = { ...point }
    director.explore(point)
  }

  const townWhole: Parameters<
    typeof createMobileSceneActions
  >[0]['townWhole'] = () => model.townWhole

  const dualBattleActive: Parameters<
    typeof createMobileSceneActions
  >[0]['dualBattle'] = () => dualBattle.active

  const closeBattle: Parameters<
    typeof createMobileSceneActions
  >[0]['closeBattle'] = () =>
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

function mountOverview(options: MobilePlayfieldOptions): void {
  const { model, scenery, renderer, input } = options
  const { overview } = scenery.surfaces
  const { mobilePointer, mapPan } = input

  const getState: Parameters<
    typeof connectOverviewControls
  >[0]['getState'] = () => model.engine

  const onCenter: Parameters<typeof connectOverviewControls>[0]['onCenter'] = (
    point,
  ) => {
    mapPan.cancel()
    model.focus = null
    model.selectedPoint = null
    mobilePointer.send(point, RECENTER_MAP)
  }

  const onInspect: Parameters<
    typeof connectOverviewControls
  >[0]['onInspect'] = (point) => mobilePointer.send(point, INSPECT_SCENE)

  const onTownFocus: Parameters<
    typeof connectOverviewControls
  >[0]['onTownFocus'] = (point) => {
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

function mountSceneInput(options: MobilePlayfieldOptions): MobilePlayfield {
  const { model, scenery, renderer, battleDisplay } = options
  const { scene } = scenery.surfaces
  const { cameraView, dualBattle } = battleDisplay

  function blocksBattleTouch(): boolean | undefined {
    const splitBattle = model.engine.mode === 'battle' && dualBattle.active

    return splitBattle && model.engine.battleCamera?.active
  }

  const sceneActions = mountSceneActions(options)

  const inBattle: Parameters<
    typeof connectMobileSceneInput
  >[0]['inBattle'] = () => model.engine.mode === 'battle'

  const onPinch: Parameters<typeof connectMobileSceneInput>[0]['onPinch'] = (
    distance,
    previous,
  ) => {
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

function mountFrames(options: MobilePlayfieldOptions): void {
  const { shell, scenery, model, renderer, battleDisplay, layers } = options
  const { scene, original, context } = scenery.surfaces

  const getWindowToken: Parameters<
    typeof startMobileSceneFrames
  >[0]['getWindowToken'] = () => model.engine.windowToken

  const inBattleStartMobileSceneFrames: Parameters<
    typeof startMobileSceneFrames
  >[0]['inBattle'] = () => model.engine.mode === 'battle'

  const labelCenter: Parameters<
    typeof startMobileSceneFrames
  >[0]['labelCenter'] = () => scenery.sceneLabels.labelCenter(model.engine)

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

function mountViewport(options: MobilePlayfieldOptions): void {
  const { shell, scenery, model, input } = options
  const { root, viewportAnchor, rootSize } = shell
  const { scene } = scenery.surfaces
  const topBar = required(root.querySelector('.mobile-top'), 'mobile top bar')

  function captureBattleSelection(): BattlePoint | null {
    if (model.engine.mode === 'battle') {
      options.syncBattleSelection()
    }

    return model.engine.mode === 'battle' ? model.selectedPoint : null
  }

  function restoreBattleSelection(selected: BattlePoint | null): void {
    model.selectedPoint = selected
    model.focus =
      model.engine.mode === 'battle' ? selected || model.battleCamera : null
  }

  function recoverScene(): void {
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

export function mountMobilePlayfield(
  options: MobilePlayfieldOptions,
): MobilePlayfield {
  const gestures = mountSceneInput(options)
  mountFrames(options)
  mountViewport(options)

  return gestures
}
