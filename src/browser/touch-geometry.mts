import type { PointerSurface, TouchViewport } from './touch-geometry.types.mts'

export interface TouchGeometry {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
  readonly revision: number
}

interface TouchBounds {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly width?: number
  readonly height?: number
}

interface TouchTarget {
  readonly ownerDocument?: { readonly defaultView: TouchViewport | null }
  getBoundingClientRect(): TouchBounds
}

interface PointerClick {
  readonly detail: number
  readonly pointerType?: string
  readonly sourceCapabilities?: { readonly firesTouchEvents: boolean } | null
}

interface ViewportState {
  key: string
  value: number
}

const viewports = new WeakMap<TouchViewport, ViewportState>()
const comparedEdges: readonly ('left' | 'top' | 'width' | 'height')[] = [
  'left',
  'top',
  'width',
  'height',
]

function viewportKey(view: TouchViewport): string {
  const visual = view.visualViewport

  return [
    view.innerWidth,
    view.innerHeight,
    visual?.width,
    visual?.height,
    visual?.offsetLeft,
    visual?.offsetTop,
    visual?.scale,
  ].join(':')
}

function refresh(view: TouchViewport, state: ViewportState): void {
  const next = viewportKey(view)
  if (next === state.key) return

  state.key = next
  state.value++
}

function watchViewport(view: TouchViewport): ViewportState {
  const state = { key: viewportKey(view), value: 0 }

  const changed = () => refresh(view, state)

  viewports.set(view, state)
  view.addEventListener('resize', changed)
  view.addEventListener('orientationchange', () => {
    state.value++
    changed()
  })
  view.visualViewport?.addEventListener('resize', changed)
  view.visualViewport?.addEventListener('scroll', changed)

  return state
}

function revision(view: TouchViewport | null | undefined): number {
  if (!view) return 0

  const state = viewports.get(view) ?? watchViewport(view)
  refresh(view, state)

  return state.value
}

export function touchGeometry(element: TouchTarget): TouchGeometry {
  const bounds = element.getBoundingClientRect()

  return {
    left: bounds.left,
    top: bounds.top,
    width: bounds.width ?? bounds.right - bounds.left,
    height: bounds.height ?? bounds.bottom - bounds.top,
    revision: revision(element.ownerDocument?.defaultView),
  }
}

export function sameTouchGeometry(
  element: TouchTarget,
  before: TouchGeometry | null | undefined,
): boolean {
  if (!before) return false

  const now = touchGeometry(element)

  return (
    now.revision === before.revision &&
    comparedEdges.every((edge) => Math.abs(now[edge] - before[edge]) < 1)
  )
}

export function localPointer(
  element: PointerSurface,
  event: Pick<MouseEvent, 'clientX' | 'clientY'>,
): { x: number; y: number } | null {
  const bounds = element.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return null

  return {
    x: (event.clientX - bounds.left) * (element.clientWidth / bounds.width),
    y: (event.clientY - bounds.top) * (element.clientHeight / bounds.height),
  }
}

export const isPointerClick = (event: PointerClick): boolean =>
  event.detail > 0 ||
  !!event.pointerType ||
  !!event.sourceCapabilities?.firesTouchEvents
