import { createBattleDirector } from './battle-director.mjs'
import { createBattleDualView } from './battle-dual-view.mjs'
import { battleGuidance } from './battle-guidance.mjs'
import { resetVerticalBattle } from './battle-vertical.mjs'
import { forgetBattlePictures } from './engine/engine-pictures.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { getLanguage } from './i18n.mjs'
import { createMobileBattleCamera } from './mobile-battle-camera.mjs'
import { createDetailCamera } from './scene-camera.mjs'

import type { BattleDualView } from './battle-dual-view.mjs'
import type { BattlePoint, BattleUnit } from './battle-state.mjs'
import type { MobileBattleCamera } from './mobile-battle-camera.types.mjs'
import type {
  MobileBattleDisplay,
  MobileBattleDisplayControls,
  MobileBattleDisplayOptions,
} from './mobile-battle-display.types.mjs'
import type { MobileBattleTracking } from './mobile-scene-frame.types.mjs'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function createDisplayControls(
  options: MobileBattleDisplayOptions,
  cameraView: MobileBattleCamera,
  dualBattle: BattleDualView,
): MobileBattleDisplayControls {
  const { root, rootSize, scene, model, viewControl, teamMount } = options

  function syncBattleView(): void {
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

  function toggleBattleView(): void {
    const chosen = model.selectedPoint
    cameraView.toggleView()
    options.resetGestures()
    model.selectedPoint = chosen
    syncBattleView()
    options.renderPanel()
    options.renderControls()
  }

  function prepareBattle(): void {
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

export function createMobileBattleDisplay(
  options: MobileBattleDisplayOptions,
): MobileBattleDisplay {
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

  function getMode(): string {
    return model.engine.mode
  }

  function getView(): 'whole' | 'close' | 'vertical' {
    return cameraView.verticalActive() ? 'vertical' : cameraView.orientedView()
  }

  function onFocus(point: BattlePoint, unit?: BattleUnit | null): void {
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

  function followActor(): void {
    model.selectedPoint = null
    model.battleMove = false
    const actor = battleGuidance(model.engine).actor
    if (actor) {
      model.focus = model.engine.focus || actor
      model.battleCamera = { ...model.focus }
    }
  }

  function updateTracking(): MobileBattleTracking {
    const tracking = director.frame(model.engine, model.selectedPoint)
    cameraView.syncVertical()
    dualBattle.sync()

    return tracking
  }

  function reducedMotion(): boolean {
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
