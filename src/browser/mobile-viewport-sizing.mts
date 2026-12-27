import type { ViewportGeometry } from './mobile-viewport-conditions.types.mjs'
import type { OrientedViewportGeometry } from './mobile-viewport-sizing.types.mjs'

const MATCHING_WIDTH_TOLERANCE = 2

function isAligned(geometry: ViewportGeometry, isLandscape: boolean): boolean {
  const hasUsableSize = geometry.width > 0 && geometry.height > 0
  const matchesOrientation = isLandscape
    ? geometry.width >= geometry.height
    : geometry.height >= geometry.width

  return hasUsableSize && matchesOrientation
}

function orientVisibleGeometry({
  layout,
  inner,
  visible,
  isLandscape,
}: OrientedViewportGeometry): ViewportGeometry {
  const needsRotation = isLandscape
    ? visible.width <= visible.height
    : visible.width >= visible.height
  if (!needsRotation) {
    return visible
  }

  if (isAligned(layout, isLandscape)) {
    return layout
  }

  if (isAligned(inner, isLandscape)) {
    return inner
  }

  const width = visible.height
  const height = visible.width

  return { width, height }
}

export function fitViewportOrientation(
  readings: OrientedViewportGeometry,
): ViewportGeometry {
  const { inner, isLandscape, zoomed } = readings
  const finalGeometry = orientVisibleGeometry(readings)
  const widthGap = Math.abs(inner.width - finalGeometry.width)
  const matchesInnerViewport =
    widthGap < MATCHING_WIDTH_TOLERANCE && isAligned(inner, isLandscape)

  if (zoomed || !matchesInnerViewport) {
    return finalGeometry
  }

  const width = finalGeometry.width
  const height = Math.min(finalGeometry.height, inner.height)

  return { width, height }
}
