export function submitWithoutValidation(form) {
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
}

export function announceGameState(detail) {
  window.dispatchEvent(new CustomEvent('goonk-state', { detail }))
}

export function signalTouchMove(surface, touches) {
  const move = new Event('touchmove', { bubbles: true })
  Object.defineProperty(move, 'touches', { value: touches })
  surface.dispatchEvent(move)
}

export function announceMapPreview(detail) {
  window.dispatchEvent(new CustomEvent('goonk-map-preview', { detail }))
}

export function requestDismissal(root) {
  root.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  )
}

export function landPen(surface, position) {
  surface.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      pointerType: 'pen',
      ...position,
    }),
  )
}
