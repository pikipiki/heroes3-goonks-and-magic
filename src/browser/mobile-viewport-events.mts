import type {
  ViewportEventBinding,
  ViewportHandlers,
} from './mobile-viewport.types.mjs'

const WATCHDOG_MS = 250
const PASSIVE = { passive: true }

export function bindViewportEvents(
  browser: Window,
  viewport: VisualViewport | null,
  handlers: ViewportHandlers,
): () => void {
  const bindings: ViewportEventBinding[] = [
    [browser, 'resize', handlers.resize],
    [browser, 'orientationchange', handlers.rotate],
    [browser.screen?.orientation, 'change', handlers.rotate],
    [browser, 'scroll', handlers.schedule],
    [browser.document, 'focusin', handlers.schedule],
    [browser.document, 'focusout', handlers.schedule],
    [browser, 'pageshow', handlers.wake],
    [browser, 'focus', handlers.wake],
    [browser, 'fullscreenchange', handlers.resize],
    [browser.document, 'visibilitychange', handlers.wake],
    [viewport ?? undefined, 'resize', handlers.resize],
    [viewport ?? undefined, 'scroll', handlers.schedule],
  ]
  for (const [target, event, listener] of bindings) {
    if (typeof target?.addEventListener === 'function') {
      target.addEventListener(event, listener, PASSIVE)
    }
  }

  const watchdog =
    typeof browser.setInterval === 'function'
      ? browser.setInterval(handlers.schedule, WATCHDOG_MS)
      : null

  function unbind(): void {
    if (watchdog !== null) {
      browser.clearInterval(watchdog)
    }

    for (const [target, event, listener] of bindings) {
      if (typeof target?.removeEventListener === 'function') {
        target.removeEventListener(event, listener)
      }
    }
  }

  return unbind
}
