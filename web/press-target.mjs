const isNode = (target) => 'nodeType' in target
const isElement = (target) => 'closest' in target
export const nodeOf = (target) => (target && isNode(target) ? target : null)
export const elementOf = (target) =>
  target && isElement(target) ? target : null
export function capturePointer(button, pointerId) {
  try {
    button.setPointerCapture(pointerId)
  } catch {}
}
export function releasePointer(button, pointerId) {
  try {
    button.releasePointerCapture(pointerId)
  } catch {}
}
export function releaseCapturedPointer(button, pointerId) {
  try {
    if (button.hasPointerCapture(pointerId))
      button.releasePointerCapture(pointerId)
  } catch {}
}
