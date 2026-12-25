import { releasedOnSameButton } from './mobile-press.mjs'
import {
  capturePointer,
  elementOf,
  releaseCapturedPointer,
} from './press-target.mjs'
import {
  isPointerClick,
  touchGeometry,
  type TouchGeometry,
} from './touch-geometry.mjs'

interface BattlePress {
  readonly button: HTMLButtonElement
  readonly disabledAtStart: boolean
  readonly pointerId: number
  readonly clientX: number
  readonly clientY: number
  readonly context: string
  readonly geometry: TouchGeometry
}

const controls = '.mobile-top button,.mobile-nav button'
const largestTravel = 12

const contextOf = ({ dataset }: HTMLElement) =>
  `${dataset['mode']}:${dataset['sheet'] || ''}`

function consume(event: Event) {
  event.preventDefault()
  event.stopImmediatePropagation()
}

function loadStyles() {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./battle-controls.css', import.meta.url).href
  document.head.append(link)
}

function holdControl(
  button: HTMLButtonElement,
  { pointerId, clientX, clientY }: PointerEvent,
  context: string,
): BattlePress {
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

export function protectBattleControls(root: HTMLElement): {
  cancel: () => void
} {
  let held: BattlePress | null = null
  let activating = false

  const cancel = () => {
    held = null
  }

  const press = (event: PointerEvent) => {
    cancel()
    if (root.dataset['mode'] !== 'battle') return

    if (event.isPrimary === false) {
      consume(event)
      window.dispatchEvent(new Event('goonk-second-touch'))

      return
    }

    const button = elementOf(event.target)?.closest<HTMLButtonElement>(controls)
    if (!button || event.button > 0) return

    held = holdControl(button, event, contextOf(root))
    consume(event)
    capturePointer(button, event.pointerId)
  }

  const release = (event: PointerEvent) => {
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
