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

export function liftFinger(surface, pointerId, position) {
  surface.dispatchEvent(
    new PointerEvent('pointerup', {
      bubbles: true,
      cancelable: true,
      pointerId,
      pointerType: 'touch',
      ...position,
    }),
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

function requestSheet(root, name) {
  root.dispatchEvent(new CustomEvent(name))
}

export function requestArmySheet(root) {
  requestSheet(root, 'goonk-open-army')
}

export function requestGroupRecruitment(root) {
  requestSheet(root, 'goonk-recruit-all')
}

const gameEvents = new Set([
  'goonk-artifacts',
  'goonk-autosave-status',
  'goonk-battle-loss-preference',
  'goonk-hd-portraits',
  'goonk-language',
  'goonk-map-preview',
  'goonk-mobile-mounted',
  'goonk-notice',
  'goonk-open-hosted-match',
  'goonk-portraits',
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

export function losePointerCapture(surface, pointerId) {
  surface.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId }))
}

export function sendCompatibilityClick(control) {
  return control.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
  )
}

export function clearFilePick(input) {
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

export function startNativeDrag(surface) {
  return surface.dispatchEvent(new Event('dragstart', { cancelable: true }))
}

export function changeCanvasContext(canvas, change) {
  return canvas.dispatchEvent(
    new Event(`webglcontext${change}`, { cancelable: true }),
  )
}

const playbackSignals = new Set([
  'ended',
  'loadedmetadata',
  'pause',
  'play',
  'timeupdate',
])

export function reportPlayback(media, name) {
  if (!playbackSignals.has(name)) throw new Error(`Unknown signal: ${name}`)
  media.dispatchEvent(new Event(name))
}

export function pressSliderKey(slider, key) {
  slider.focus()
  slider.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}

export function sendLateEvent(removed, name) {
  if (removed.isConnected) throw new Error('A player can still reach it')
  removed.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }))
}
