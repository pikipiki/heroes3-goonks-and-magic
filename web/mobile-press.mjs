import {
  capturePointer,
  elementOf,
  nodeOf,
  releaseCapturedPointer,
  releasePointer,
} from './press-target.mjs'
import { isPointerClick, touchGeometry } from './touch-geometry.mjs'
const compatibilityDelay = 1000
const largestDrift = 6
const largestTravel = 12
const largestTouchTravel = 14
const clickGuards = new WeakMap()
const travelBetween = (start, end) =>
  Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY)
const isSecondary = (event) => event.isPrimary === false || event.button > 0
const createPress = (button, { pointerId, clientX, clientY }) => ({
  button,
  pointerId,
  clientX,
  clientY,
  geometry: touchGeometry(button),
})
function notifyGuard(target, event) {
  if (target) clickGuards.get(target)?.keydown(event)
}
export function notifyProtectedKeyboardActivation(root, event) {
  notifyGuard(root, event)
  notifyGuard(event.target, event)
}
function compatibilityClickGuard(clock) {
  let until = 0
  return {
    start() {
      until = clock() + compatibilityDelay
    },
    keydown(event) {
      if (event.key === 'Enter' || event.key === ' ') until = 0
    },
    matches: (event) =>
      isPointerClick(event) || (event.isTrusted === true && clock() < until),
  }
}
function edgesOf({ left, top, width, height }) {
  return { left, top, right: left + width, bottom: top + height }
}
function hasMoved(now, before) {
  const edges = edgesOf(now)
  const start = edgesOf(before)
  return (
    now.revision !== before.revision ||
    Math.abs(edges.left - start.left) > largestDrift ||
    Math.abs(edges.top - start.top) > largestDrift ||
    Math.abs(edges.right - start.right) > largestDrift ||
    Math.abs(edges.bottom - start.bottom) > largestDrift
  )
}
export function releasedOnSameButton(button, before, { clientX, clientY }) {
  if (!button.isConnected || button.disabled) return false
  const now = touchGeometry(button)
  if (hasMoved(now, before)) return false
  const { left, top, right, bottom } = edgesOf(now)
  if (clientX < left || clientX > right || clientY < top || clientY > bottom)
    return false
  return button.contains(
    button.ownerDocument.elementFromPoint(clientX, clientY),
  )
}
function keepReleaseOn(button, clicks) {
  const doc = button.ownerDocument
  const gesture = new AbortController()
  const options = { capture: true, signal: gesture.signal }
  const finish = () => gesture.abort()
  const keep = (event) => {
    if (button.contains(nodeOf(event.target))) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  doc.addEventListener('pointerdown', finish, options)
  doc.addEventListener('keydown', finish, options)
  doc.addEventListener('mousedown', keep, options)
  doc.addEventListener(
    'click',
    (event) => {
      if (!clicks.matches(event)) return
      finish()
      keep(event)
    },
    options,
  )
}
export function bindPress(button, activate, { clock = () => Date.now() } = {}) {
  button.dataset['directPress'] = 'true'
  let press = null
  const clicks = compatibilityClickGuard(clock)
  button.addEventListener('keydown', (event) => clicks.keydown(event))
  clickGuards.set(button, clicks)
  button.addEventListener('pointerdown', (event) => {
    if (button.disabled || isSecondary(event)) return
    clicks.start()
    press = createPress(button, event)
    capturePointer(button, event.pointerId)
  })
  button.addEventListener('pointercancel', () => {
    press = null
  })
  button.addEventListener('pointerup', (event) => {
    if (!press || press.pointerId !== event.pointerId) return
    const start = press
    press = null
    releaseCapturedPointer(button, event.pointerId)
    if (
      travelBetween(start, event) > largestTravel ||
      !releasedOnSameButton(button, start.geometry, event)
    )
      return
    event.preventDefault()
    event.stopPropagation()
    keepReleaseOn(button, clicks)
    activate()
  })
  button.addEventListener('click', (event) => {
    event.stopPropagation()
    if (!button.disabled && !clicks.matches(event)) activate()
  })
}
function keepChoiceOnPress(root, clicks) {
  let pressed = null
  const release = () => {
    const choice = pressed
    pressed = null
    return choice
  }
  root.addEventListener(
    'pointerdown',
    ({ target, clientX, clientY }) => {
      const label = elementOf(target)?.closest('label')
      pressed = label ? { label, clientX, clientY } : null
    },
    true,
  )
  root.addEventListener('pointercancel', release, true)
  root.addEventListener('keydown', release, true)
  root.addEventListener(
    'click',
    (event) => {
      if (!clicks.matches(event)) return
      const choice = release()
      if (!choice || choice.label.contains(nodeOf(event.target))) return
      if (travelBetween(choice, event) > largestTravel) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (choice.label.isConnected) choice.label.control?.click()
    },
    true,
  )
}
function keepMouseOnTap(root) {
  let pressed = null
  let tapped = null
  root.addEventListener(
    'pointerdown',
    (event) => {
      tapped = null
      pressed = elementOf(event.target)?.closest('button')
    },
    true,
  )
  root.addEventListener(
    'pointerup',
    () => {
      tapped = pressed
    },
    true,
  )
  root.addEventListener(
    'mousedown',
    (event) => {
      if (!tapped || tapped.contains(nodeOf(event.target))) return
      event.preventDefault()
      event.stopPropagation()
    },
    true,
  )
}
function watchInterruptions(cancel) {
  window.addEventListener('blur', cancel)
  window.addEventListener('orientationchange', cancel)
  document.addEventListener('visibilitychange', cancel)
}
export function protectTouchClicks(
  root,
  { context = () => '', clock = () => Date.now() } = {},
) {
  let held = null
  let activating = false
  const clicks = compatibilityClickGuard(clock)
  const cancel = () => {
    held = null
  }
  clickGuards.set(root, clicks)
  keepChoiceOnPress(root, clicks)
  root.addEventListener('keydown', (event) => clicks.keydown(event), true)
  keepMouseOnTap(root)
  root.addEventListener(
    'pointerdown',
    (event) => {
      if (isSecondary(event)) return
      clicks.start()
      const button = elementOf(event.target)?.closest('button')
      if (!button || !root.contains(button) || button.disabled) return
      if (button.dataset['directPress'] === 'true') return
      held = { ...createPress(button, event), context: context() }
      capturePointer(button, event.pointerId)
    },
    true,
  )
  root.addEventListener('pointercancel', cancel, true)
  root.addEventListener(
    'pointerup',
    (event) => {
      if (!held || held.pointerId !== event.pointerId) return
      const press = held
      held = null
      event.preventDefault()
      event.stopPropagation()
      releasePointer(press.button, event.pointerId)
      if (
        press.context !== context() ||
        travelBetween(press, event) > largestTouchTravel ||
        !releasedOnSameButton(press.button, press.geometry, event)
      )
        return
      keepReleaseOn(press.button, clicks)
      activating = true
      try {
        press.button.click()
      } finally {
        activating = false
      }
    },
    true,
  )
  root.addEventListener(
    'click',
    (event) => {
      if (activating || !elementOf(event.target)?.closest('button')) return
      if (!clicks.matches(event)) return
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    true,
  )
  watchInterruptions(cancel)
  return { cancel }
}
