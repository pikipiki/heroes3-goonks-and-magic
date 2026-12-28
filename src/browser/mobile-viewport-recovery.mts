import { editingViewport } from './mobile-viewport-conditions.mjs'

import type {
  ViewportRecoveryCallbacks,
  ViewportRecovery,
  ViewportState,
} from './mobile-viewport.types.mjs'

const WAKE_SAMPLES = [60, 150, 300, 500, 800, 1500, 2500]
const ROTATION_SAMPLES = [50, 120, 250, 450, 750, 1500, 2500]
const RECOVERY_SAMPLE_MS = 10

function resetScroll(browser: Window): void {
  if (typeof browser.scrollTo === 'function') {
    try {
      browser.scrollTo(0, 0)
    } catch {}
  }
}

export function createViewportRecovery(
  browser: Window,
  state: ViewportState,
  callbacks: ViewportRecoveryCallbacks,
): ViewportRecovery {
  let recovery: ReturnType<typeof setInterval> | undefined

  function clearRecovery(): void {
    if (recovery !== undefined) {
      clearInterval(recovery)
      recovery = undefined
    }
  }

  function sampleRecovery(rotating: boolean): void {
    if (callbacks.inactive()) {
      return
    }

    if (!rotating) {
      resetScroll(browser)
    } else {
      const didScroll = browser.scrollX || browser.scrollY
      if (!editingViewport(browser) && didScroll) {
        resetScroll(browser)
      }

      callbacks.update()
    }

    callbacks.schedule()
  }

  function beginRecovery(rotating: boolean): void {
    clearRecovery()
    state.lastLayoutWidth = undefined
    state.rotationPending = true
    resetScroll(browser)
    if (rotating) {
      callbacks.update()
    }

    callbacks.schedule()
    const samples = rotating ? ROTATION_SAMPLES : WAKE_SAMPLES
    const started = Date.now()
    let index = 0

    function checkRecovery(): void {
      const elapsed = Date.now() - started
      let next = samples[index]
      while (next !== undefined && next <= elapsed) {
        index += 1
        sampleRecovery(rotating)
        next = samples[index]
      }

      if (next === undefined) {
        clearRecovery()
      }
    }

    recovery = setInterval(checkRecovery, RECOVERY_SAMPLE_MS)
  }

  function onWake(): void {
    if (!callbacks.inactive()) {
      beginRecovery(false)
    }
  }

  function onOrientationChange(): void {
    beginRecovery(true)
  }

  return { wake: onWake, rotate: onOrientationChange, stop: clearRecovery }
}
