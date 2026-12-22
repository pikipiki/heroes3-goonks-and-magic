export function signalElement(element, name) {
  element.dispatchEvent(new Event(name))
}

export function signalWindow(name) {
  window.dispatchEvent(new Event(name))
}

export const startDrag = (element) =>
  element.dispatchEvent(new Event('dragstart', { cancelable: true }))

export const signalResize = (viewport) =>
  viewport.dispatchEvent(new Event('resize'))

export const signalFromChild = (element, name) =>
  element.dispatchEvent(new Event(name, { bubbles: true }))

export const signalSubmit = (form) =>
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
