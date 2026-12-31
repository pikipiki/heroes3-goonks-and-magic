import type { LayoutPoint } from './mobile-layout.mjs'
import type { MapTouchView } from './map-relief-touch.types.mjs'

const EDGE = 4
const BEYOND_EDGE = 40

function nativePlace(
  place: LayoutPoint,
  { region, centre }: MapTouchView,
): LayoutPoint {
  const across = region.x + region.w / 2 + place.x - centre.x
  const down = region.y + region.h / 2 + place.y - centre.y

  return { x: across, y: down }
}

function overflow(value: number, start: number, length: number): number {
  const least = start + EDGE
  const most = start + length - EDGE

  if (value < least) {
    return value - least - BEYOND_EDGE
  }

  return value > most ? value - most + BEYOND_EDGE : 0
}

export function missingDistance(
  place: LayoutPoint,
  view: MapTouchView,
): LayoutPoint | undefined {
  const { region } = view
  const native = nativePlace(place, view)
  const across = overflow(native.x, region.x, region.w)
  const down = overflow(native.y, region.y, region.h)
  const isInside = across === 0 && down === 0

  return isInside ? undefined : { x: across, y: down }
}

export function touchOf(place: LayoutPoint, view: MapTouchView): LayoutPoint {
  const { layout } = view
  const native = nativePlace(place, view)
  const across = layout.dx + (native.x - layout.x) * layout.scale
  const down = layout.dy + (native.y - layout.y) * layout.scale

  return { x: across, y: down }
}
