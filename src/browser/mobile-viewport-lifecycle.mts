import { coalesceViewportResize } from './mobile-motion.mjs'
import { editingViewport } from './mobile-viewport-conditions.mjs'
import { connectWakeRecovery } from './wake-recovery.mjs'

import type {
  MobileViewportLifecycleOptions,
  MobileViewportMetrics,
} from './mobile-viewport-lifecycle.types.mjs'

const CONTROLS_HEIGHT_INCREMENT = 4
const CONTROLS_HEIGHT_PROPERTY = '--mobile-top-height'

function measureViewport(
  root: HTMLElement,
  scene: HTMLCanvasElement,
  topBar: Element,
): MobileViewportMetrics {
  const controlsBottom = topBar.getBoundingClientRect().bottom
  const viewportTop = root.getBoundingClientRect().top
  const controlRows = Math.ceil(
    (controlsBottom - viewportTop) / CONTROLS_HEIGHT_INCREMENT,
  )
  const topHeight = controlRows * CONTROLS_HEIGHT_INCREMENT
  const width = root.clientWidth
  const height = root.clientHeight
  const sceneWidth = scene.clientWidth
  const sceneHeight = scene.clientHeight

  return { width, height, sceneWidth, sceneHeight, top: topHeight }
}

function isTyping(): boolean {
  return editingViewport(window)
}

export function bindMobileViewportLifecycle({
  root,
  topBar,
  scene,
  battlePanel,
  rootSize,
  resetGestures,
  cancelTouches,
  recoverScene,
  renderControls,
  captureBattleSelection,
  restoreBattleSelection,
}: MobileViewportLifecycleOptions): void {
  let lastLandscape = rootSize.width > rootSize.height

  function readViewport(): MobileViewportMetrics {
    return measureViewport(root, scene, topBar)
  }

  function renderViewport(metrics: MobileViewportMetrics): void {
    const selected = captureBattleSelection()
    const viewportKey = `${metrics.width}:${metrics.height}`
    if (battlePanel._viewportKey !== viewportKey) {
      battlePanel._viewportKey = viewportKey
      battlePanel.scrollTop = 0
      battlePanel.scrollLeft = 0
    }

    resetGestures()
    restoreBattleSelection(selected)
    root.style.setProperty(CONTROLS_HEIGHT_PROPERTY, `${metrics.top}px`)
  }

  function syncOrientationControls(): void {
    const landscape = rootSize.width > rootSize.height
    if (landscape !== lastLandscape) {
      lastLandscape = landscape
      renderControls()
    }
  }

  const resize = coalesceViewportResize(readViewport, renderViewport)

  function onWindowResize(): void {
    cancelTouches()
    resize()
    renderControls()
  }

  function onRotate(): void {
    resetGestures()
    resize()
    renderControls()
  }

  function onViewportResize(): void {
    resize()
    syncOrientationControls()
  }

  function onObservedResize(): void {
    syncOrientationControls()
    resize()
  }

  connectWakeRecovery({
    root,
    isTyping,
    onChange: resetGestures,
    onReturn: recoverScene,
    onSettled: resize,
  })
  window.addEventListener('resize', onWindowResize)
  window.addEventListener('orientationchange', onRotate)
  window.visualViewport?.addEventListener('resize', onViewportResize)
  window.visualViewport?.addEventListener('scroll', resize)
  window.addEventListener('blur', resetGestures)
  const viewportObserver = new ResizeObserver(onObservedResize)
  viewportObserver.observe(root)
  viewportObserver.observe(topBar)

  resize()
}
