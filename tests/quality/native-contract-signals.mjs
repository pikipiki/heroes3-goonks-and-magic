export function submitWithoutValidation(form) {
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
}
