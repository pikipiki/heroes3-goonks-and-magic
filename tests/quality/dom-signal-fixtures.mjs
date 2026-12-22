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

export function signalPointer(element, name, details) {
  const event = new Event(name, { bubbles: true, cancelable: true })
  element.dispatchEvent(Object.assign(event, details))
  return event
}

export function signalCancelable(element, name) {
  const event = new Event(name, { cancelable: true })
  element.dispatchEvent(event)
  return event
}
