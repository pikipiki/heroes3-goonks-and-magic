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

const gameEvents = new Set([
  'goonk-battle-loss-preference',
  'goonk-language',
  'goonk-map-preview',
  'goonk-mobile-mounted',
  'goonk-state',
])

export function announceGameEvent(name, detail) {
  if (!gameEvents.has(name)) throw new Error(`Unknown game event: ${name}`)
  window.dispatchEvent(new CustomEvent(name, { detail }))
}

export function announceDocumentReady() {
  document.dispatchEvent(new Event('DOMContentLoaded'))
}

export function reportScroll(surface) {
  surface.dispatchEvent(new Event('scroll'))
}

export function turnWheel(surface) {
  surface.dispatchEvent(new WheelEvent('wheel', { bubbles: true }))
}

export function moveTouches(surface, touches) {
  const move = new Event('touchmove', { bubbles: true })
  Object.defineProperty(move, 'touches', { value: touches })
  surface.dispatchEvent(move)
}

export function losePointerCapture(surface) {
  surface.dispatchEvent(new PointerEvent('lostpointercapture'))
}

export function pressSliderKey(slider, key) {
  slider.focus()
  slider.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}

export function repeatPendingSubmit(form) {
  const waiting = [...form.elements].some(
    (control) => control.type === 'submit' && control.disabled,
  )
  if (!waiting) throw new Error('A player can still send this form')
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
}

export function sendLateEvent(removed, name) {
  if (removed.isConnected) throw new Error('A player can still reach it')
  removed.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }))
}
