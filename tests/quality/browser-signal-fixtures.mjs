export function signalWindow(name) {
  window.dispatchEvent(new Event(name))
}

export function signalElement(element, name) {
  element.dispatchEvent(new Event(name))
}

export function signalChange(element) {
  element.dispatchEvent(new Event('change', { bubbles: true }))
}

export function signalInput(element) {
  element.dispatchEvent(new Event('input', { bubbles: true }))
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

export function liftFinger(surface, position) {
  surface.dispatchEvent(
    new PointerEvent('pointerup', { bubbles: true, ...position }),
  )
}

export function failImage(image) {
  image.dispatchEvent(new Event('error'))
}

export function signalQueuedClick(control) {
  control.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

export function requestDialogCancel(dialog) {
  return dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
}

export function signalKey(element, key) {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}
