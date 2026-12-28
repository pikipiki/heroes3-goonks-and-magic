import { bindViewportEvents } from './mobile-viewport-events.mjs'
import { createViewportRecovery } from './mobile-viewport-recovery.mjs'
import {
  fitAndroidViewport,
  fitVisibleViewport,
  readViewport,
} from './mobile-viewport-measure.mjs'
import {
  keepUneditedViewport,
  markViewport,
  positionViewport,
  viewportProbe,
} from './mobile-viewport-position.mjs'

import type {
  ViewportAnchorHandle,
  ViewportAnchorRoot,
  ViewportState,
} from './mobile-viewport.types.mjs'

export { coalesceViewportResize, createMapPan } from './mobile-motion.mjs'
export { isLandscapeOrientation } from './mobile-orientation.mjs'
export { editingViewport } from './mobile-viewport-conditions.mjs'
export { enableFullscreenOnPlay } from './mobile-fullscreen.mjs'

function applyViewport(
  root: ViewportAnchorRoot,
  browser: Window,
  viewport: VisualViewport | null,
  state: ViewportState,
  dynamic: DOMRect | undefined,
): void {
  const reading = readViewport(browser, viewport, dynamic, state)
  if (!reading) {
    return
  }

  const fitted = fitVisibleViewport(reading, viewport)
  const measured = fitAndroidViewport(
    browser,
    state.physicalViewports,
    reading,
    fitted,
  )
  if (dynamic && dynamic.width > 0) {
    state.lastDynamicWidth = dynamic.width
  }

  state.lastLayoutWidth = reading.layoutWidth
  state.rotationPending = false
  markViewport(root, browser, measured.isLandscape)
  if (!reading.editing) {
    state.lastUneditedSize = measured
  }

  const layout = keepUneditedViewport(state.lastUneditedSize, measured)
  positionViewport(root, browser, viewport, layout, reading.editing)
}

export function anchorMobileViewport(
  root: ViewportAnchorRoot,
  browser: Window = window,
): ViewportAnchorHandle {
  const viewport = browser.visualViewport
  const state: ViewportState = {
    lastLayoutWidth: undefined,
    lastDynamicWidth: undefined,
    rotationPending: true,
    lastUneditedSize: null,
    physicalViewports: new Map(),
  }
  const probe = viewportProbe(browser.document)
  let pending = false
  let disposed = false

  function inactive(): boolean {
    return disposed || browser.document?.hidden === true
  }

  function update(): void {
    if (!inactive()) {
      applyViewport(
        root,
        browser,
        viewport,
        state,
        probe?.getBoundingClientRect(),
      )
    }
  }

  function onFrame(): void {
    pending = false
    update()
  }

  function schedule(): void {
    if (disposed || pending) {
      return
    }

    pending = true
    browser.requestAnimationFrame(onFrame)
  }

  function onResize(): void {
    update()
    schedule()
  }

  const recovery = createViewportRecovery(browser, state, {
    inactive,
    update,
    schedule,
  })
  const { wake, rotate } = recovery
  const unbind = bindViewportEvents(browser, viewport, {
    resize: onResize,
    schedule,
    wake,
    rotate,
  })

  function dispose(): void {
    disposed = true
    unbind()
    probe?.remove()
    recovery.stop()
  }

  update()

  return { update: schedule, dispose }
}
