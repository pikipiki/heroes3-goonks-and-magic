import { releasedOnSameButton } from './mobile-press.mjs'
import {
  capturePointer,
  elementOf,
  nodeOf,
  releasePointer,
} from './press-target.mjs'
import { isPointerClick, touchGeometry } from './touch-geometry.mjs'
const shieldDuration = 900
const largestTravel = 12
const privateEvents = [
  'pointerdown',
  'pointermove',
  'pointerup',
  'mousedown',
  'mousemove',
  'mouseup',
  'touchstart',
  'touchmove',
  'touchend',
  'wheel',
]
export const handlesOwnPress = (button) =>
  button.dataset['directPress'] === 'true' ||
  button.hasAttribute('data-ui-accordion-summary')
const keepsNativeClick = (button) => button.hasAttribute('data-native-click')
function consume(event) {
  event.preventDefault()
  event.stopImmediatePropagation()
}
const isTouchClick = (event) =>
  event.detail > 0 ||
  ('pointerType' in event &&
    (event.pointerType === 'touch' || event.pointerType === 'pen'))
function createShield(clock) {
  let until = -Infinity
  return {
    raise() {
      until = clock() + shieldDuration
    },
    lower() {
      until = -Infinity
    },
    stops: (event) => clock() < until && isTouchClick(event),
  }
}
function shieldPage(root, shield) {
  const doc = root.ownerDocument
  doc.addEventListener('pointerdown', () => shield.lower(), true)
  doc.addEventListener(
    'click',
    (event) => {
      if (!root.contains(nodeOf(event.target)) && shield.stops(event))
        consume(event)
    },
    true,
  )
}
function keepEventsInside(root) {
  for (const type of privateEvents)
    root.addEventListener(type, (event) => event.stopPropagation())
}
function handleClicks(root, activate, shield, nativeClick) {
  root.addEventListener(
    'click',
    (event) => {
      if (shield.stops(event)) {
        consume(event)
        return
      }
      const button = elementOf(event.target)?.closest('button')
      if (!button || !root.contains(button) || handlesOwnPress(button)) return
      consume(event)
      if (button.disabled) return
      if (nativeClick || !isPointerClick(event) || keepsNativeClick(button))
        activate(button)
    },
    true,
  )
}
export function protectMenuButtons(
  root,
  activate,
  {
    context = () => '',
    clock = () => performance.now(),
    nativeClick = false,
  } = {},
) {
  let held = null
  const shield = createShield(clock)
  const cancel = () => {
    held = null
    shield.raise()
  }
  const hold = (button, event) => {
    const { pointerId, clientX, clientY } = event
    const { disabled } = button
    const geometry = touchGeometry(button)
    held = {
      button,
      pointerId,
      clientX,
      clientY,
      disabled,
      context: context(),
      geometry,
    }
    capturePointer(button, pointerId)
  }
  shieldPage(root, shield)
  root.addEventListener(
    'pointerdown',
    (event) => {
      shield.lower()
      const button = elementOf(event.target)?.closest('button')
      if (!button || !root.contains(button) || event.button > 0) return
      if (nativeClick || keepsNativeClick(button) || handlesOwnPress(button))
        return
      consume(event)
      if (event.isPrimary === false) cancel()
      else hold(button, event)
    },
    true,
  )
  root.addEventListener(
    'pointerup',
    (event) => {
      if (!held || held.pointerId !== event.pointerId) return
      const press = held
      held = null
      shield.raise()
      consume(event)
      releasePointer(press.button, event.pointerId)
      const travel = Math.hypot(
        event.clientX - press.clientX,
        event.clientY - press.clientY,
      )
      if (press.disabled || press.context !== context()) return
      if (travel > largestTravel) return
      if (releasedOnSameButton(press.button, press.geometry, event))
        activate(press.button)
    },
    true,
  )
  root.addEventListener('pointercancel', cancel, true)
  root.addEventListener(
    'lostpointercapture',
    (event) => {
      if (held?.pointerId === event.pointerId) cancel()
    },
    true,
  )
  handleClicks(root, activate, shield, nativeClick)
  keepEventsInside(root)
  return { cancel }
}
