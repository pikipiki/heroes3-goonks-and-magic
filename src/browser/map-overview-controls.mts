import {
  mapOverviewTarget,
  mapOverviewViewport,
  type MapOverview,
} from './map-overview.mjs'
import type {
  FittedLayout,
  LayoutFocus,
  LayoutPoint,
} from './mobile-layout.mjs'

const townFocusY = 187
const townWidth = 800
const secondaryButton = 2
const keyboardSide = 240
const lastPixel = keyboardSide - 1
const step = 24
const arrowSteps = new Map([
  ['ArrowLeft', { x: -step, y: 0 }],
  ['ArrowRight', { x: step, y: 0 }],
  ['ArrowUp', { x: 0, y: -step }],
  ['ArrowDown', { x: 0, y: step }],
])

export interface OverviewState {
  readonly mode: string
  readonly turn?: boolean
  readonly mapOverview?: MapOverview | null
}

export interface OverviewControlsOptions {
  readonly overview: HTMLCanvasElement
  readonly getState: () => OverviewState
  readonly getLayout: () => FittedLayout | null | undefined
  readonly onCenter: (point: LayoutPoint) => void
  readonly onInspect: (point: LayoutPoint) => void
  readonly onTownFocus: (focus: LayoutFocus) => void
}

const insideOverview = (position: number) =>
  Math.max(0, Math.min(lastPixel, position))

function pressedPoint(
  overview: HTMLCanvasElement,
  event: PointerEvent,
  map: OverviewState['mapOverview'],
) {
  const box = overview.getBoundingClientRect()

  return mapOverviewTarget(
    map,
    event.clientX - box.left - overview.clientLeft,
    event.clientY - box.top - overview.clientTop,
    overview.clientWidth,
    overview.clientHeight,
  )
}

export function connectOverviewControls({
  overview,
  getState,
  getLayout,
  onCenter,
  onInspect,
  onTownFocus,
}: OverviewControlsOptions): void {
  const center = (point: LayoutPoint | null) => {
    if (point) onCenter(point)
  }

  overview.addEventListener('pointerdown', (event) => {
    const state = getState()
    if (state.mode !== 'map') {
      const box = overview.getBoundingClientRect()
      const across = (event.clientX - box.left) / box.width
      onTownFocus({ x: across * townWidth, y: townFocusY })

      return
    }

    event.preventDefault()
    event.stopPropagation()
    if (event.button !== secondaryButton)
      center(pressedPoint(overview, event, state.mapOverview))
  })
  overview.addEventListener('contextmenu', (event) => {
    const { mode, turn, mapOverview } = getState()
    const box = mode === 'map' ? mapOverview?.rect : undefined
    if (!box || !turn) return

    event.preventDefault()
    onInspect({
      x: Math.round(box.x + box.w / 2),
      y: Math.round(box.y + box.h / 2),
    })
  })
  overview.addEventListener('keydown', (event) => {
    const { mode, mapOverview } = getState()
    const move = mode === 'map' ? arrowSteps.get(event.key) : undefined
    if (!move) return

    event.preventDefault()
    event.stopPropagation()
    const area = mapOverviewViewport(
      mapOverview,
      getLayout(),
      keyboardSide,
      keyboardSide,
    )
    if (!area) return

    const point = mapOverviewTarget(
      mapOverview,
      insideOverview(area.x + area.w / 2 + move.x),
      insideOverview(area.y + area.h / 2 + move.y),
      keyboardSide,
      keyboardSide,
    )
    center(point)
  })
}
