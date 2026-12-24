const isNode = (target: EventTarget): target is Node => 'nodeType' in target

const isElement = (target: EventTarget): target is Element =>
  'closest' in target

export const nodeOf = (target: EventTarget | null): Node | null =>
  target && isNode(target) ? target : null

export const elementOf = (target: EventTarget | null): Element | null =>
  target && isElement(target) ? target : null

export function capturePointer(button: Element, pointerId: number): void {
  try {
    button.setPointerCapture(pointerId)
  } catch {}
}

export function releasePointer(button: Element, pointerId: number): void {
  try {
    button.releasePointerCapture(pointerId)
  } catch {}
}

export function releaseCapturedPointer(
  button: Element,
  pointerId: number,
): void {
  try {
    if (button.hasPointerCapture(pointerId))
      button.releasePointerCapture(pointerId)
  } catch {}
}
