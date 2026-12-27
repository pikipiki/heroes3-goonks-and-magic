import type { ViewportGeometry } from './mobile-viewport-conditions.types.mjs'

export type OrientedViewportGeometry = {
  readonly layout: ViewportGeometry
  readonly inner: ViewportGeometry
  readonly visible: ViewportGeometry
  readonly isLandscape: boolean
  readonly zoomed: boolean
}
