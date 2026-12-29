type SignalTarget = Pick<EventTarget, 'dispatchEvent'>
type FocusableSignalTarget = SignalTarget & Pick<HTMLElement, 'focus'>
type DetachedSignalTarget = SignalTarget & Pick<Node, 'isConnected'>

type WindowSignal =
  'blur' | 'focus' | 'orientationchange' | 'pageshow' | 'resize'

type PlaybackSignal =
  'ended' | 'loadedmetadata' | 'pause' | 'play' | 'timeupdate'

type GameSignal =
  | 'goonk-artifacts'
  | 'goonk-autosave-status'
  | 'goonk-battle-loss-preference'
  | 'goonk-hd-portraits'
  | 'goonk-language'
  | 'goonk-map-preview'
  | 'goonk-mobile-mounted'
  | 'goonk-notice'
  | 'goonk-open-hosted-match'
  | 'goonk-portraits'
  | 'goonk-state'

export function signalWindow(name: WindowSignal, target?: SignalTarget): void
export function changeStorageElsewhere(key: string | null): void
export function changePageVisibility(hidden: boolean): void
export function interruptPointer(surface: SignalTarget, pointerId: number): void
export function liftFinger(
  surface: SignalTarget,
  pointerId: number,
  position: PointerEventInit,
): void
export function failImage(image: SignalTarget): void
export function announceDialogClosed(dialog: SignalTarget): void
export function requestDialogCancel(dialog: SignalTarget): boolean
export function requestArmySheet(root: SignalTarget): void
export function requestGroupRecruitment(root: SignalTarget): void
export function announceGameEvent(name: GameSignal, detail?: unknown): void
export function announceDocumentReady(): void
export function reportScroll(surface: SignalTarget): void
export function turnWheel(surface: SignalTarget): void
export function moveTouches(surface: SignalTarget, touches: unknown): void
export function losePointerCapture(
  surface: SignalTarget,
  pointerId: number,
): void
export function sendCompatibilityClick(control: SignalTarget): boolean
export function clearFilePick(input: SignalTarget): void
export function startNativeDrag(surface: SignalTarget): boolean
export function changeCanvasContext(
  canvas: SignalTarget,
  change: 'lost' | 'restored',
): boolean
export function reportPlayback(media: SignalTarget, name: PlaybackSignal): void
export function pressSliderKey(slider: FocusableSignalTarget, key: string): void
export function sendLateEvent(removed: DetachedSignalTarget, name: string): void
