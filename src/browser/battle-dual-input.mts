import {
  battleOverviewPoint,
  overviewCreature,
} from './battle-dual-geometry.mjs'
import type { BattlePoint, BattleState, BattleUnit } from './battle-state.mjs'
import type { FittedLayout, LayoutRegion } from './mobile-layout.mjs'
import { required } from './required-value.mjs'
import {
  localPointer,
  sameTouchGeometry,
  touchGeometry,
} from './touch-geometry.mjs'
import type { TouchGeometry } from './touch-geometry.mjs'

export type BattleFocusRequest = (
  point: BattlePoint,
  unit?: BattleUnit | null,
) => void

export interface ProjectionInput {
  readonly getState: () => BattleState
  readonly getLayout: () => FittedLayout | null
  readonly getDetail: () => LayoutRegion | null
  readonly onFocus: BattleFocusRequest
}

interface Press extends BattlePoint {
  readonly id: number
  readonly geometry: TouchGeometry
  moved: boolean
}

const WHOLE_FIELD: LayoutRegion = { x: 0, y: 0, w: 800, h: 555 }
const arrowSteps = new Map<string, BattlePoint>([
  ['ArrowLeft', { x: -88, y: 0 }],
  ['ArrowRight', { x: 88, y: 0 }],
  ['ArrowUp', { x: 0, y: -84 }],
  ['ArrowDown', { x: 0, y: 84 }],
])

function focusTouchedPoint(
  canvas: HTMLCanvasElement,
  event: PointerEvent,
  { getState, getLayout, onFocus }: ProjectionInput,
) {
  const local = localPointer(canvas, event)
  if (!local) return

  const { clientWidth, clientHeight } = canvas
  const inside = battleOverviewPoint(
    local.x,
    local.y,
    clientWidth,
    clientHeight,
  )
  const point =
    inside ??
    battleOverviewPoint(local.x, local.y, clientWidth, clientHeight, true)
  const scale = getLayout()?.scale || 1
  if (point)
    onFocus(point, overviewCreature(inside, getState().battleUnits, scale))
}

function moveFocus(
  event: KeyboardEvent,
  { getLayout, getDetail, onFocus }: ProjectionInput,
) {
  const step = arrowSteps.get(event.key)
  if (!step || !getLayout()) return

  event.preventDefault()
  const view = getDetail() ?? WHOLE_FIELD
  onFocus({
    x: Math.max(0, Math.min(800, view.x + view.w / 2 + step.x)),
    y: Math.max(0, Math.min(555, view.y + view.h / 2 + step.y)),
  })
}

export function bindProjectionInput(
  canvas: HTMLCanvasElement,
  input: ProjectionInput,
): () => void {
  const owner = canvas.ownerDocument
  const view = required(owner.defaultView, 'battle window')
  const events = new AbortController()
  const listeners = { signal: events.signal }
  let press: Press | null = null

  const cancel = () => {
    press = null
  }

  const begin = (event: PointerEvent) => {
    if (event.isPrimary === false || event.button !== 0) return

    event.preventDefault()
    canvas.setPointerCapture(event.pointerId)
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      geometry: touchGeometry(canvas),
    }
  }

  const follow = (event: PointerEvent) => {
    if (press?.id !== event.pointerId) return

    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 9)
      press.moved = true
  }

  const finish = (event: PointerEvent) => {
    if (press?.id !== event.pointerId) return

    const { moved, geometry } = press
    press = null
    if (!moved && sameTouchGeometry(canvas, geometry))
      focusTouchedPoint(canvas, event, input)
  }

  canvas.addEventListener('pointerdown', begin, listeners)
  canvas.addEventListener('pointermove', follow, listeners)
  canvas.addEventListener('pointerup', finish, listeners)
  canvas.addEventListener('pointercancel', cancel, listeners)
  canvas.addEventListener('lostpointercapture', cancel, listeners)
  view.addEventListener('blur', cancel, listeners)
  view.addEventListener('goonk-second-touch', cancel, listeners)
  owner.addEventListener('visibilitychange', cancel, listeners)
  canvas.addEventListener(
    'keydown',
    (event) => moveFocus(event, input),
    listeners,
  )

  return () => {
    events.abort()
    if (press && canvas.hasPointerCapture?.(press.id))
      canvas.releasePointerCapture(press.id)

    cancel()
  }
}
