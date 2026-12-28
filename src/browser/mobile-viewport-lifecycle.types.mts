import type { LayoutPoint } from './mobile-layout.mjs'
import type { createRootSize } from './root-size.mjs'

export type MobileViewportLifecycleOptions = {
  root: HTMLElement
  topBar: Element
  scene: HTMLCanvasElement
  battlePanel: HTMLElement & { _viewportKey?: string }
  rootSize: ReturnType<typeof createRootSize>
  resetGestures: () => void
  cancelTouches: () => void
  recoverScene: () => void
  renderControls: () => void
  captureBattleSelection: () => LayoutPoint | null
  restoreBattleSelection: (selection: LayoutPoint | null) => void
}

export type MobileViewportMetrics = {
  width: number
  height: number
  sceneWidth: number
  sceneHeight: number
  top: number
}
