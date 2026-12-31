export function verticalBattleGeometry(width, height) {
  const scale = Math.min((width - 8) / 492, (height - 12) / 800)
  const left = (width - 492 * scale) / 2
  const centeredTop = (height - 800 * scale) / 2
  const spare = height - 8 - (centeredTop + (800 - 58) * scale + 22)
  const top = centeredTop + Math.max(0, Math.min(32, spare))
  return {
    scale,
    left,
    top,
    project: (point) => ({
      x: left + (point.y - 66) * scale,
      y: top + (800 - point.x) * scale,
    }),
    unproject: (point) => ({
      x: 800 - (point.y - top) / scale,
      y: 66 + (point.x - left) / scale,
    }),
  }
}
export function animatedBattlePosition(previous, next, elapsed, duration = 50) {
  const progress = Math.max(0, Math.min(1, elapsed / duration))
  return {
    x: previous.x + (next.x - previous.x) * progress,
    y: previous.y + (next.y - previous.y) * progress,
  }
}
export function pickVerticalUnit(point, units, markers = []) {
  const [marker] = markers
    .map((item) => ({
      ...item,
      distance: Math.hypot(point.x - item.x, point.y - item.y),
    }))
    .filter((item) => item.distance <= item.r)
    .sort((first, second) => first.distance - second.distance)
  if (marker) return marker.unit
  const touched = units.filter(
    (area) =>
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  )
  return touched.at(-1)?.unit
}
