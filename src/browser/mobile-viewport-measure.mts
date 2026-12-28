import {
  editingViewport,
  isStaleCssViewport,
} from './mobile-viewport-conditions.mjs'
import { fitViewportOrientation } from './mobile-viewport-sizing.mjs'
import { isLandscapeOrientation } from './mobile-orientation.mjs'

import type { ViewportGeometry } from './mobile-viewport-conditions.types.mjs'
import type {
  ViewportDimension,
  ViewportReading,
  ViewportState,
} from './mobile-viewport.types.mjs'

const NORMAL_SCALE_MIN = 0.99
const NORMAL_SCALE_MAX = 1.01
const ANDROID_AGENT = /Android/u

export function readViewport(
  browser: Window,
  viewport: VisualViewport | null,
  dynamic: DOMRect | undefined,
  state: ViewportState,
): ViewportReading | undefined {
  const layoutElement = browser.document?.documentElement
  const layoutWidth = layoutElement?.clientWidth || browser.innerWidth
  const layoutHeight = layoutElement?.clientHeight || browser.innerHeight
  const scale = viewport?.scale ?? 1
  const dynamicWidth = dynamic?.width ?? 0
  const previousDynamicWidth = state.lastDynamicWidth
  const canCompareDynamicWidth =
    dynamicWidth > 0 && previousDynamicWidth !== undefined
  const dynamicChanged = canCompareDynamicWidth
    ? Math.abs(dynamicWidth - previousDynamicWidth) > 2
    : false
  const hasStableViewport = !dynamicChanged && !state.rotationPending
  const zoomed = scale > NORMAL_SCALE_MAX && hasStableViewport
  if (zoomed && layoutWidth === state.lastLayoutWidth) {
    return undefined
  }

  const width = zoomed ? layoutWidth : (viewport?.width ?? layoutWidth)
  const height = zoomed ? layoutHeight : (viewport?.height ?? layoutHeight)
  const hasUsableSize = width > 0 && height > 0
  if (!hasUsableSize) {
    return undefined
  }

  const layout = { width: layoutWidth || width, height: layoutHeight || height }
  const inner = { width: browser.innerWidth, height: browser.innerHeight }
  const visible = { width, height }
  const isLandscape = isLandscapeOrientation(
    browser,
    layout.width,
    layout.height,
  )
  const editing = editingViewport(browser)
  const visibleViewport = viewport && viewport.width > 0 && viewport.height > 0
  const hasVisualArea = Boolean(visibleViewport)

  return {
    layoutWidth,
    layout,
    inner,
    visible,
    dynamic,
    dynamicChanged,
    editing,
    zoomed,
    isLandscape,
    scale,
    hasVisualArea,
  }
}

export function fitVisibleViewport(
  reading: ViewportReading,
  viewport: VisualViewport | null,
): ViewportDimension {
  const { layout, visible, dynamic, dynamicChanged, editing, zoomed, scale } =
    reading
  let { isLandscape } = reading
  const fitted = fitViewportOrientation(reading)
  const unambiguousVisible = Math.abs(visible.width - visible.height) > 2
  const comparison = unambiguousVisible ? visible : fitted
  const staleDynamic = isStaleCssViewport(
    dynamic,
    dynamicChanged,
    isLandscape,
    layout,
    comparison,
  )
  const dynamicHeight = dynamic?.height ?? 0
  const dynamicWidth = dynamic?.width ?? 0
  const usableDynamic = dynamicWidth > 0 && dynamicHeight > 0
  const allowDynamic = !zoomed && !editing
  const cssViewport = usableDynamic && allowDynamic && !staleDynamic
  const autoScaled = scale < NORMAL_SCALE_MIN && reading.hasVisualArea
  let { width, height } = fitted

  if (cssViewport) {
    width = dynamicWidth
    height = dynamicHeight
    const normalScale = scale >= NORMAL_SCALE_MIN && scale <= NORMAL_SCALE_MAX
    if (viewport && normalScale) {
      const sameWidth = Math.abs(viewport.width - width) < 2
      if (viewport.width > 0 && sameWidth) {
        height = Math.min(height, viewport.height)
      }
    }

    isLandscape = width > height
  }

  if (autoScaled && viewport) {
    const layoutLandscape = layout.width > layout.height
    const viewportLandscape = viewport.width > viewport.height
    if (viewportLandscape !== layoutLandscape) {
      width = viewport.width
      height = viewport.height
    } else if (!cssViewport) {
      width = layout.width
      height = Math.min(layout.height, viewport.height * scale)
    }

    isLandscape = width > height
  }

  return { width, height, isLandscape }
}

export function fitAndroidViewport(
  browser: Window,
  physicalViewports: Map<string, ViewportGeometry>,
  reading: ViewportReading,
  viewport: ViewportDimension,
): ViewportDimension {
  const android = ANDROID_AGENT.test(browser.navigator?.userAgent || '')
  const screenWidth = browser.screen?.width ?? 0
  const screenHeight = browser.screen?.height ?? 0
  const physicalScreen = screenWidth > 0 && screenHeight > 0
  const measurePhysical = android && !reading.zoomed
  if (!measurePhysical || !physicalScreen) {
    return viewport
  }

  const screenLongEdge = Math.max(screenWidth, screenHeight)
  const screenShortEdge = Math.min(screenWidth, screenHeight)
  const physicalWidth = viewport.isLandscape ? screenLongEdge : screenShortEdge
  const physicalHeight = viewport.isLandscape ? screenShortEdge : screenLongEdge
  const screenKey = `${physicalWidth}:${physicalHeight}`
  const sizeFits =
    viewport.width <= physicalWidth + 2 && viewport.height <= physicalHeight + 2
  if (sizeFits) {
    if (!reading.editing) {
      const { width, height } = viewport
      physicalViewports.set(screenKey, { width, height })
    }

    return viewport
  }

  const previous = physicalViewports.get(screenKey)
  const width = previous?.width ?? Math.min(viewport.width, physicalWidth)
  const height = previous?.height ?? Math.min(viewport.height, physicalHeight)
  const isLandscape = width > height

  return { width, height, isLandscape }
}
