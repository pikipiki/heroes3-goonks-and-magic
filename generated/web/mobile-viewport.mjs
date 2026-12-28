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
export { coalesceViewportResize, createMapPan } from './mobile-motion.mjs'
export { isLandscapeOrientation } from './mobile-orientation.mjs'
export { editingViewport } from './mobile-viewport-conditions.mjs'
export { enableFullscreenOnPlay } from './mobile-fullscreen.mjs'
function applyViewport(root, browser, viewport, state, dynamic) {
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
export function anchorMobileViewport(root, browser = window) {
  const viewport = browser.visualViewport
  const state = {
    lastLayoutWidth: undefined,
    lastDynamicWidth: undefined,
    rotationPending: true,
    lastUneditedSize: null,
    physicalViewports: new Map(),
  }
  const probe = viewportProbe(browser.document)
  let pending = false
  let disposed = false
  function inactive() {
    return disposed || browser.document?.hidden === true
  }
  function update() {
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
  function onFrame() {
    pending = false
    update()
  }
  function schedule() {
    if (disposed || pending) {
      return
    }
    pending = true
    browser.requestAnimationFrame(onFrame)
  }
  function onResize() {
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
  function dispose() {
    disposed = true
    unbind()
    probe?.remove()
    recovery.stop()
  }
  update()
  return { update: schedule, dispose }
}
