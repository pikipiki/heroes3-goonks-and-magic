import { paintBattleMarks, paintBattlePreviews } from './battle-marks.mjs'
import { paintMobilePortraitBattle } from './mobile-portrait-battle.mjs'
import { fitMobileScene } from './mobile-scene-layout.mjs'
import { paintMapPicture, paintTownPicture } from './scene-overview.mjs'
import { touchGeometry } from './touch-geometry.mjs'
import { paintEnemyLosses } from './ui/battle-losses.mjs'

import type { FittedLayout } from './mobile-layout.mjs'
import type { MobileBattleTracking } from './mobile-scene-frame.types.mjs'
import type {
  MobileSceneProjection,
  MobileSceneRenderer,
  MobileSceneRendererOptions,
} from './mobile-scene-renderer.types.mjs'
import type { TouchGeometry } from './touch-geometry.mjs'

function createProjection(
  options: MobileSceneRendererOptions,
): MobileSceneProjection {
  const { scene, cameraView, overviewMount, frameDetail } = options
  let layout: FittedLayout | null = null
  let portrait = false
  let paintedGeometry: TouchGeometry | null = null

  function fitLayout(
    width: number,
    height: number,
    tracking: MobileBattleTracking,
  ): FittedLayout {
    const fitted = fitMobileScene({
      size: { width, height },
      state: options.current(),
      camera: options.camera(),
      tracking,
      focus: options.focus(),
      zoom: options.zoom(),
      landscape: options.landscape(),
      townWhole: options.townWhole(),
      still: options.still(),
      dualBattle: options.dualBattle.active,
      view: cameraView.orientedView(),
      frameDetail,
    })
    layout = fitted.layout
    portrait = false
    options.setCamera(fitted.camera)

    return layout
  }

  function paintPortrait(tracking?: MobileBattleTracking): boolean {
    const next = paintMobilePortraitBattle({
      scene,
      context: options.context,
      size: options.size,
      state: options.current(),
      selected: options.selected(),
      director: options.director,
      tracking,
    })
    if (!next) {
      return false
    }

    cameraView.setGeometry(next)
    layout = null
    portrait = true
    paintedGeometry = touchGeometry(scene)
    overviewMount.hide()

    return true
  }

  const getLayout: MobileSceneProjection['getLayout'] = () => layout

  function clearLayout(): void {
    layout = null
    portrait = false
  }

  function reset(): void {
    clearLayout()
    paintedGeometry = null
  }

  const isPainted: MobileSceneProjection['isPainted'] = () =>
    layout !== null || portrait

  const getPaintedGeometry: MobileSceneProjection['getPaintedGeometry'] = () =>
    paintedGeometry

  function setPaintedGeometry(geometry: TouchGeometry): void {
    paintedGeometry = geometry
  }

  return {
    fitLayout,
    getLayout,
    clearLayout,
    reset,
    isPainted,
    getPaintedGeometry,
    setPaintedGeometry,
    paintPortrait,
  }
}

function paintFlatBattle(
  options: MobileSceneRendererOptions,
  tracking: MobileBattleTracking,
  layout: FittedLayout,
): void {
  const { root, original, context, dualBattle } = options
  if (!dualBattle.active) {
    paintBattleMarks(context, {
      state: options.current(),
      effective: options.effectiveBattle(),
      layout,
      selected: options.selected(),
      moving: options.isMoving(),
      tracking,
    })
  }

  paintEnemyLosses(context, options.effectiveBattle(), layout)
  options.syncBattleView()
  dualBattle.paint(
    original,
    layout,
    options.selected(),
    tracking,
    options.isMoving(),
  )
  paintBattlePreviews(root, options.current(), options.selected())
}

export function createMobileSceneRenderer(
  options: MobileSceneRendererOptions,
): MobileSceneRenderer {
  const {
    root,
    scene,
    original,
    context,
    overviewContext,
    size,
    overviewMount,
    town,
  } = options
  const projection = createProjection(options)

  function paintPortraitFrame(tracking: MobileBattleTracking): boolean {
    if (!projection.paintPortrait(tracking)) {
      return false
    }

    options.syncBattleView()
    paintBattlePreviews(root, options.current(), options.selected())

    return true
  }

  function paintTown(width: number, height: number): boolean {
    if (
      !town.paint(
        context,
        width,
        height,
        options.current(),
        options.townPortraitEnabled(),
      )
    ) {
      return false
    }

    projection.clearLayout()
    overviewMount.hide()

    return true
  }

  function paintOverview(layout: FittedLayout): void {
    if (options.current().mode === 'map') {
      overviewMount.toggle(Boolean(options.current().mapOverview))
      if (overviewMount.mounted) {
        paintMapPicture(
          overviewContext,
          original,
          options.current().mapOverview,
          layout,
        )
      }
    }

    if (options.current().mode === 'town') {
      overviewMount.show()
      paintTownPicture(overviewContext, original, layout)
    }
  }

  const paintBattle: MobileSceneRenderer['paintBattle'] = (tracking, layout) =>
    paintFlatBattle(options, tracking, layout)

  function release(): void {
    size.release(scene)
    projection.clearLayout()
    overviewMount.hide()
  }

  return {
    ...projection,
    paintPortraitFrame,
    paintTown,
    paintOverview,
    paintBattle,
    release,
  }
}
