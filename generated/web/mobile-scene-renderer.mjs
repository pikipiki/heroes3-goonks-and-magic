import { paintBattleMarks, paintBattlePreviews } from './battle-marks.mjs'
import { paintMobilePortraitBattle } from './mobile-portrait-battle.mjs'
import { fitMobileScene } from './mobile-scene-layout.mjs'
import { paintMapPicture, paintTownPicture } from './scene-overview.mjs'
import { touchGeometry } from './touch-geometry.mjs'
import { paintEnemyLosses } from './ui/battle-losses.mjs'
function createProjection(options) {
  const { scene, cameraView, overviewMount, frameDetail } = options
  let layout = null
  let portrait = false
  let paintedGeometry = null
  function fitLayout(width, height, tracking) {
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
  function paintPortrait(tracking) {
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
  const getLayout = () => layout
  function clearLayout() {
    layout = null
    portrait = false
  }
  function reset() {
    clearLayout()
    paintedGeometry = null
  }
  const isPainted = () => layout !== null || portrait
  const getPaintedGeometry = () => paintedGeometry
  function setPaintedGeometry(geometry) {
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
function paintFlatBattle(options, tracking, layout) {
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
export function createMobileSceneRenderer(options) {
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
  function paintPortraitFrame(tracking) {
    if (!projection.paintPortrait(tracking)) {
      return false
    }
    options.syncBattleView()
    paintBattlePreviews(root, options.current(), options.selected())
    return true
  }
  function paintTown(width, height) {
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
  function paintOverview(layout) {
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
  const paintBattle = (tracking, layout) =>
    paintFlatBattle(options, tracking, layout)
  function release() {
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
