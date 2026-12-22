export function submitWithoutValidation(form) {
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
}

export function announceGameState(detail) {
  window.dispatchEvent(new CustomEvent('goonk-state', { detail }))
}
