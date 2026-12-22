const minimumTouchSize = 44
export const canCloseTavern = (state) =>
  state?.mode === 'dialog' && state.dialogKind === 'tavern'
export function nativeCloseTarget(state, layout, width, height) {
  return canCloseTavern(state)
    ? nativeDialogTarget(state?.dialogCloseRect, layout, width, height)
    : null
}
export function nativeDialogTarget(rect, layout, width, height) {
  if (!layout || !rect || rect.w <= 0 || rect.h <= 0) return null
  const centerX = layout.dx + (rect.x + rect.w / 2 - layout.x) * layout.scale
  const centerY = layout.dy + (rect.y + rect.h / 2 - layout.y) * layout.scale
  if (centerX < 0 || centerY < 0 || centerX > width || centerY > height)
    return null
  const targetWidth = Math.min(
    width,
    Math.max(minimumTouchSize, rect.w * layout.scale),
  )
  const targetHeight = Math.min(
    height,
    Math.max(minimumTouchSize, rect.h * layout.scale),
  )
  return {
    x: Math.max(0, Math.min(width - targetWidth, centerX - targetWidth / 2)),
    y: Math.max(0, Math.min(height - targetHeight, centerY - targetHeight / 2)),
    w: targetWidth,
    h: targetHeight,
  }
}
