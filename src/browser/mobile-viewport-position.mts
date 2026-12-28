import { viewportNotchSide } from './mobile-notch-side.mjs'

import type { ViewportGeometry } from './mobile-viewport-conditions.types.mts'
import type {
  ViewportAnchorRoot,
  ViewportDimension,
  ViewportStyleKey,
} from './mobile-viewport.types.mts'

const PROBE_CLASS = 'mobile-viewport__probe'
const KEYBOARD_HEIGHT_GAP = 40
const KEYBOARD_MARGIN = 8
const STYLE_KEYS: readonly ViewportStyleKey[] = [
  'position',
  'right',
  'bottom',
  'left',
  'top',
  'width',
  'height',
]

export function viewportProbe(
  document: Document | undefined,
): HTMLDivElement | undefined {
  const probe = document?.createElement?.('div')
  if (document && probe) {
    probe.setAttribute('aria-hidden', 'true')
    probe.className = PROBE_CLASS
    document.body.append(probe)
  }

  return probe
}

export function keepUneditedViewport(
  previous: ViewportGeometry | null,
  measured: ViewportDimension,
): ViewportGeometry {
  if (previous && measured.isLandscape === previous.width > previous.height) {
    const width = previous.width
    const height = Math.max(measured.height, previous.height)

    return { width, height }
  }

  return measured
}

function keyboardCorrection(
  browser: Window,
  viewport: VisualViewport,
  layout: ViewportGeometry,
): number {
  if (
    viewport.height <= 0 ||
    viewport.height >= layout.height - KEYBOARD_HEIGHT_GAP
  ) {
    return 0
  }

  const activeRect = browser.document?.activeElement?.getBoundingClientRect?.()
  const visibleBottom = viewport.height - KEYBOARD_MARGIN
  if (activeRect && activeRect.bottom > visibleBottom) {
    return Math.max(
      0,
      Math.min(
        Math.max(0, activeRect.top - KEYBOARD_MARGIN),
        activeRect.bottom - visibleBottom,
      ),
    )
  }

  return 0
}

function viewportTop(
  browser: Window,
  viewport: VisualViewport | null,
  layout: ViewportGeometry,
  editing: boolean,
): number {
  const documentTop = browser.scrollY || 0
  const pageTop = viewport?.pageTop
  const visualOffset = Math.max(0, viewport?.offsetTop || 0)
  const alignsWithScroll =
    Math.abs((pageTop || 0) - documentTop - visualOffset) < 2
  const actualScrollTop = alignsWithScroll
    ? documentTop + visualOffset
    : documentTop
  const hasPageTop = pageTop !== undefined && Number.isFinite(pageTop)
  const usePageOffset = editing && hasPageTop
  const anchoredTop = usePageOffset ? pageTop : actualScrollTop
  const correctKeyboard = editing && viewport
  const correction = correctKeyboard
    ? keyboardCorrection(browser, viewport, layout)
    : 0

  return anchoredTop - correction
}

export function positionViewport(
  root: ViewportAnchorRoot,
  browser: Window,
  viewport: VisualViewport | null,
  layout: ViewportGeometry,
  editing: boolean,
): void {
  const pageLeft = viewport?.pageLeft
  const hasPageLeft = pageLeft !== undefined && Number.isFinite(pageLeft)
  const usePageOffset = editing && hasPageLeft
  const left = usePageOffset ? pageLeft : browser.scrollX || 0
  const anchoredTop = viewportTop(browser, viewport, layout, editing)
  const next = {
    position: 'absolute',
    right: 'auto',
    bottom: 'auto',
    left: `${left}px`,
    top: `${anchoredTop}px`,
    width: `${layout.width}px`,
    height: `${layout.height}px`,
  }
  const { style } = root
  for (const keyName of STYLE_KEYS) {
    if (style[keyName] !== next[keyName]) {
      style[keyName] = next[keyName]
    }
  }
}

export function markViewport(
  root: ViewportAnchorRoot,
  browser: Window,
  isLandscape: boolean,
): void {
  const { dataset } = root
  if (!dataset) {
    return
  }

  const orientation = isLandscape ? 'landscape' : 'portrait'
  if (dataset.orientation !== orientation) {
    dataset.orientation = orientation
  }

  const notchSide = viewportNotchSide(
    isLandscape,
    browser.orientation,
    browser.screen?.orientation,
  )
  if (dataset.notchSide !== notchSide) {
    dataset.notchSide = notchSide
  }
}
