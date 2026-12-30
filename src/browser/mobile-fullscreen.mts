import type {
  FullscreenEvents,
  FullscreenWindow,
} from './mobile-viewport.types.mjs'

const PLAY_BUTTON =
  'button:is([data-ui="begin"],[data-start-game],[data-campaign-start],[data-room-action="start"],[data-hosted-play])'
const FULLSCREEN_DISPLAY =
  '(display-mode: standalone), (display-mode: fullscreen)'
const CAPTURE = { capture: true }
const FULLSCREEN_OPTIONS: FullscreenOptions = { navigationUI: 'hide' }

function isPlayControl(
  candidate: unknown,
): candidate is Pick<HTMLButtonElement, 'disabled'> {
  const isElement = candidate !== null && typeof candidate === 'object'
  if (!isElement || !('disabled' in candidate)) {
    return false
  }

  return typeof candidate.disabled === 'boolean'
}

function playButton(
  event: FullscreenEvents['pointerdown'],
): Pick<HTMLButtonElement, 'disabled'> | null | undefined {
  const target = event.target
  const hasClosest = target && 'closest' in target
  if (hasClosest && typeof target.closest === 'function') {
    const button: unknown = Reflect.apply(target.closest, target, [PLAY_BUTTON])
    if (button === null || button === undefined) {
      return button
    }

    if (isPlayControl(button)) {
      return button
    }
  }

  return undefined
}

export function enableFullscreenOnPlay(
  browser: FullscreenWindow = window,
): void {
  const document = browser.document
  const surface = document.documentElement
  if (
    !document.fullscreenEnabled ||
    typeof surface.requestFullscreen !== 'function'
  ) {
    return
  }

  if (
    browser.navigator.standalone ||
    browser.matchMedia(FULLSCREEN_DISPLAY).matches
  ) {
    return
  }

  let requested = false
  let gesture: { button: ReturnType<typeof playButton> } | null = null

  function rememberPress(event: FullscreenEvents['pointerdown']): void {
    const button = playButton(event)
    gesture = { button }
  }

  function resetGesture(): void {
    gesture = null
  }

  function resetRequest(): void {
    requested = false
  }

  function requestOnPlay(event: FullscreenEvents['click']): void {
    const canRequest = event.isTrusted && !document.fullscreenElement
    if (requested || !canRequest) {
      return
    }

    const button = playButton(event)
    if (!button || button.disabled) {
      return
    }

    if (gesture && gesture.button !== button) {
      return
    }

    requested = true
    surface.requestFullscreen(FULLSCREEN_OPTIONS).catch(resetRequest)
  }

  document.addEventListener('pointerdown', rememberPress, CAPTURE)
  document.addEventListener('keydown', resetGesture, CAPTURE)
  document.addEventListener('click', requestOnPlay, CAPTURE)
}
