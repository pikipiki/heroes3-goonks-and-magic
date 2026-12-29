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

function mountSceneInput(options: MobilePlayfieldOptions): MobilePlayfield {
  const { model, scenery, renderer, battleDisplay, engine, input } = options
  const { scene, overview } = scenery.surfaces
  const { cameraView, dualBattle, director } = battleDisplay
  const { mobilePointer, mapPan } = input

  function blocksBattleTouch(): boolean | undefined {
    const splitBattle = model.engine.mode === 'battle' && dualBattle.active

    return splitBattle && model.engine.battleCamera?.active
  }

  const sceneActions = createMobileSceneActions({
    current: () => model.engine,
    getLayout: renderer.getLayout,
    getVertical: () =>
      cameraView.verticalActive() ? cameraView.getGeometry() : null,
    getFocus: () => model.focus,
    getSelected: () => model.selectedPoint,
    select: (point) => {
      model.selectedPoint = point
    },
    focus: (point) => {
      model.focus = point
    },
    exploreBattle: (point) => {
      model.battleCamera = { ...point }
      director.explore(point)
    },
    townWhole: () => model.townWhole,
    dualBattle: () => dualBattle.active,
    closeBattle: () =>
      nativeBattleClose(
        scene.clientWidth,
        scene.clientHeight,
        cameraView.orientedView(),
      ),
    panMap: mapPan.add,
    battleTap: options.selectBattlePoint,
    building: engine.newBuilding,
    heroMove: engine.heroMove,
    pointer: mobilePointer,
    command: engine.command,
  })
  const gestures = connectMobileSceneInput({
    scene,
    getPaintedGeometry: renderer.getPaintedGeometry,
    isPainted: renderer.isPainted,
    verticalActive: cameraView.verticalActive,
    paintPortrait: renderer.paintPortrait,
    inBattle: () => model.engine.mode === 'battle',
    blocksBattleTouch,
    onPinch: (distance, previous) => {
      model.zoom = limitZoom((model.zoom * distance) / previous)
    },
    onDrag: sceneActions.drag,
    onTap: sceneActions.tapScene,
    onLost: options.resetGestures,
  })
  connectOverviewControls({
    overview,
    getState: () => model.engine,
    getLayout: renderer.getLayout,
    onCenter: (point) => {
      mapPan.cancel()
      model.focus = null
      model.selectedPoint = null
      mobilePointer.send(point, RECENTER_MAP)
    },
    onInspect: (point) => mobilePointer.send(point, INSPECT_SCENE),
    onTownFocus: (point) => {
      model.townWhole = false
      model.focus = point
    },
  })

  return gestures
}

function mountFrames(options: MobilePlayfieldOptions): void {
  const { shell, scenery, model, renderer, battleDisplay, layers } = options
  const { scene, original, context } = scenery.surfaces
  startMobileSceneFrames({
    ...layers,
    root: shell.root,
    scene,
    original,
    context,
    size: scenery.sceneSize,
    getWindowToken: () => model.engine.windowToken,
    inBattle: () => model.engine.mode === 'battle',
    updateBattleTracking: battleDisplay.updateTracking,
    releaseScene: renderer.release,
    portraitTown: renderer.paintTown,
    labelCenter: () => scenery.sceneLabels.labelCenter(model.engine),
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
