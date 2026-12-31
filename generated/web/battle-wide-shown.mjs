let shownPicker
export function markWideField(picker) {
  shownPicker = picker
}
export function isWideFieldShown() {
  return shownPicker !== undefined
}
export function wideFieldPoint(point) {
  return shownPicker?.(point)
}
