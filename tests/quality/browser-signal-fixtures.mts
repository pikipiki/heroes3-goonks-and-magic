import type {
  SignalTarget,
  FocusableSignalTarget,
  DetachedSignalTarget,
  WindowSignal,
  PlaybackSignal,
  GameSignal,
} from './browser-signal-fixtures.types.mts'

const windowSignals = new Set([
  'blur',
  'focus',
  'orientationchange',
  'pageshow',
  'resize',
])

export function signalWindow(
  name: WindowSignal,
  target: SignalTarget = window,
): void {
  if (!windowSignals.has(name)) throw new Error(`Unknown signal: ${name}`)
  target.dispatchEvent(new Event(name))
}

export function changeStorageElsewhere(key: string | null): void {
  window.dispatchEvent(new StorageEvent('storage', { key }))
}

export function changePageVisibility(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: hidden,
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

export function interruptPointer(
  surface: SignalTarget,
  pointerId: number,
): void {
  surface.dispatchEvent(
    new PointerEvent('pointercancel', { bubbles: true, pointerId }),
  )
}

export function liftFinger(
  surface: SignalTarget,
  pointerId: number,
  position: PointerEventInit,
): void {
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

export function failImage(image: SignalTarget): void {
  image.dispatchEvent(new Event('error'))
}

export function announceDialogClosed(dialog: SignalTarget): void {
  dialog.dispatchEvent(new Event('close'))
}

export function requestDialogCancel(dialog: SignalTarget): boolean {
  return dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
}

function requestSheet(root: SignalTarget, name: string): void {
  root.dispatchEvent(new CustomEvent(name))
}

export function requestArmySheet(root: SignalTarget): void {
  requestSheet(root, 'goonk-open-army')
}

export function requestGroupRecruitment(root: SignalTarget): void {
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

export function announceGameEvent(name: GameSignal, detail?: unknown): void {
  if (!gameEvents.has(name)) throw new Error(`Unknown game event: ${name}`)
  window.dispatchEvent(new CustomEvent(name, { detail }))
}

export function announceDocumentReady(): void {
  document.dispatchEvent(new Event('DOMContentLoaded'))
}

export function reportScroll(surface: SignalTarget): void {
  surface.dispatchEvent(new Event('scroll'))
}

export function turnWheel(surface: SignalTarget): void {
  surface.dispatchEvent(new WheelEvent('wheel', { bubbles: true }))
}

export function moveTouches(surface: SignalTarget, touches: unknown): void {
  const move = new Event('touchmove', { bubbles: true })
  Object.defineProperty(move, 'touches', { value: touches })
  surface.dispatchEvent(move)
}

export function losePointerCapture(
  surface: SignalTarget,
  pointerId: number,
): void {
  surface.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId }))
}

export function sendCompatibilityClick(control: SignalTarget): boolean {
  return control.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
  )
}

export function clearFilePick(input: SignalTarget): void {
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

export function startNativeDrag(surface: SignalTarget): boolean {
  return surface.dispatchEvent(new Event('dragstart', { cancelable: true }))
}

export function changeCanvasContext(
  canvas: SignalTarget,
  change: 'lost' | 'restored',
): boolean {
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

export function reportPlayback(
  media: SignalTarget,
  name: PlaybackSignal,
): void {
  if (!playbackSignals.has(name)) throw new Error(`Unknown signal: ${name}`)
  media.dispatchEvent(new Event(name))
}

export function pressSliderKey(
  slider: FocusableSignalTarget,
  key: string,
): void {
  slider.focus()
  slider.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}

export function sendLateEvent(
  removed: DetachedSignalTarget,
  name: string,
): void {
  if (removed.isConnected) throw new Error('A player can still reach it')
  removed.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }))
}
