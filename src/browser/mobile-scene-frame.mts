import { paintCreaturePortraits } from './creature-portraits.mjs'
import { shownWindowToken } from './engine/engine-pictures.mjs'
import { paintScene } from './scene-overview.mjs'
import { touchGeometry } from './touch-geometry.mjs'

import type { MobileSceneFrameOptions } from './mobile-scene-frame.types.mjs'

const EMPTY_BATTLEFIELD_COLOR = '#26351b'

function isShowingOldWindow(options: MobileSceneFrameOptions): boolean {
  const token = options.getWindowToken()
  const tracksWindow =
    options.root.dataset.uiLoading !== 'true' && token !== undefined
  if (!tracksWindow) {
    return false
  }

  const visible = shownWindowToken()

  return visible !== undefined && token !== visible
}

export function startMobileSceneFrames(options: MobileSceneFrameOptions): void {
  const { root, scene, original, context, size } = options

  function frame(): void {
    requestAnimationFrame(frame)
    if (document.hidden || !original.width) {
      return
    }

    if (options.waitsForTransition() || isShowingOldWindow(options)) {
      return
    }

    paintCreaturePortraits(root)
    if (options.overlayViews.some((view) => view.active)) {
      return
    }

    if (options.beforeBattle.some((view) => view.paint(original))) {
      options.releaseScene()

      return
    }

    const tracking = options.updateBattleTracking()
    if (options.afterBattle.some((view) => view.paint(original))) {
      options.releaseScene()

      return
    }

    const width = scene.clientWidth
    const height = scene.clientHeight
    if (!width || !height) {
      return
    }

    const pixels = size.fit(
      scene,
      width,
      height,
      Math.min(devicePixelRatio || 1, 2),
    )
    context.setTransform(pixels.x, 0, 0, pixels.y, 0, 0)
    if (options.portraitTown(width, height)) {
      return
    }

    options.labelCenter()
    if (options.verticalBattle()) {
      if (!options.portraitBattle(tracking)) {
        context.fillStyle = EMPTY_BATTLEFIELD_COLOR
        context.fillRect(0, 0, width, height)
        options.clearLayout()
      }

      return
    }

    const layout = options.fitLayout(width, height, tracking)
    context.setTransform(pixels.x, 0, 0, pixels.y, 0, 0)
    context.clearRect(0, 0, width, height)
    paintScene(context, original, layout)
    options.paintOverview(layout)
    options.setPaintedGeometry(touchGeometry(scene))
    if (options.inBattle()) {
      options.paintBattle(tracking, layout)
    }
  }

  requestAnimationFrame(frame)
}
