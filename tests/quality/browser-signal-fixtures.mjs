const windowSignals = new Set([
  'blur',
  'focus',
  'orientationchange',
  'pageshow',
  'resize',
])

export function signalWindow(name, target = window) {
  if (!windowSignals.has(name)) throw new Error(`Unknown signal: ${name}`)
  target.dispatchEvent(new Event(name))
}

export function changeStorageElsewhere(key) {
  window.dispatchEvent(new StorageEvent('storage', { key }))
}

export function changePageVisibility(hidden) {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: hidden,
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

export function interruptPointer(surface, pointerId) {
  surface.dispatchEvent(
    new PointerEvent('pointercancel', { bubbles: true, pointerId }),
  )
}

export function failImage(image) {
  image.dispatchEvent(new Event('error'))
}

export function announceDialogClosed(dialog) {
  dialog.dispatchEvent(new Event('close'))
}

export function requestDialogCancel(dialog) {
  return dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
}

export function requestArmySheet(root) {
  root.dispatchEvent(new Event('goonk-open-army'))
}
