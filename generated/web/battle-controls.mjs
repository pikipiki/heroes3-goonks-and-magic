import { releasedOnSameButton } from './mobile-press.mjs'
import {
  capturePointer,
  elementOf,
  releaseCapturedPointer,
} from './press-target.mjs'
import { isPointerClick, touchGeometry } from './touch-geometry.mjs'
const controls = '.mobile-top button,.mobile-nav button'
const largestTravel = 12
const contextOf = ({ dataset }) =>
  `${dataset['mode']}:${dataset['sheet'] || ''}`
function consume(event) {
  event.preventDefault()
  event.stopImmediatePropagation()
}
function loadStyles() {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./battle-controls.css', import.meta.url).href
  document.head.append(link)
}
function holdControl(button, { pointerId, clientX, clientY }, context) {
  return {
    button,
    disabledAtStart: button.disabled,
    pointerId,
    clientX,
    clientY,
    context,
    geometry: touchGeometry(button),
  }
}
export function protectBattleControls(root) {
  let held = null
  let activating = false
  const cancel = () => {
    held = null
  }
  const press = (event) => {
    cancel()
    if (root.dataset['mode'] !== 'battle') return
    if (event.isPrimary === false) {
      consume(event)
      window.dispatchEvent(new Event('goonk-second-touch'))
      return
    }
    const button = elementOf(event.target)?.closest(controls)
    if (!button || event.button > 0) return
    held = holdControl(button, event, contextOf(root))
    consume(event)
    capturePointer(button, event.pointerId)
  }
  const release = (event) => {
    if (!held || event.pointerId !== held.pointerId) return
    const { button, disabledAtStart, context, geometry, clientX, clientY } =
      held
    cancel()
    consume(event)
    releaseCapturedPointer(button, event.pointerId)
    const travel = Math.hypot(event.clientX - clientX, event.clientY - clientY)
    if (disabledAtStart || context !== contextOf(root)) return
    if (travel > largestTravel) return
    if (!releasedOnSameButton(button, geometry, event)) return
    activating = true
    try {
      button.click()
    } finally {
      activating = false
    }
  }
  root.addEventListener('pointerdown', press, true)
  root.addEventListener('pointerup', release, true)
  root.addEventListener(
    'pointercancel',
    (event) => {
      if (held?.pointerId !== event.pointerId) return
      cancel()
      consume(event)
    },
    true,
  )
  root.addEventListener(
    'lostpointercapture',
    (event) => {
      if (held?.pointerId === event.pointerId) cancel()
    },
    true,
  )
  root.addEventListener(
    'click',
    (event) => {
      if (activating || !elementOf(event.target)?.closest('button')) return
      if (isPointerClick(event)) consume(event)
    },
    true,
  )
  window.addEventListener('blur', cancel)
  document.addEventListener('visibilitychange', cancel)
  loadStyles()
  return { cancel }
}
