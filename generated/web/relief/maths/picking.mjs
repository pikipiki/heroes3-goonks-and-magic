import { itemBox } from './item-box.mjs'
const MIN_VISIBLE_OPACITY = 0.5
export function pickItem(point, scene, isSolid) {
  const pickedEntry = scene.items.findLast((sceneItem) =>
    isItemTouched(sceneItem, scene.camera, point, isSolid),
  )
  return pickedEntry?.name
}
function isItemTouched(sceneItem, camera, point, isSolid) {
  if (sceneItem.opacity < MIN_VISIBLE_OPACITY) {
    return false
  }
  const screenBox = itemBox(sceneItem, camera)
  if (screenBox === undefined) {
    return false
  }
  if (point.x < screenBox.left) {
    return false
  }
  if (point.x > screenBox.right) {
    return false
  }
  if (point.y < screenBox.top) {
    return false
  }
  if (point.y > screenBox.bottom) {
    return false
  }
  const pixel = touchedPixel(point, screenBox, sceneItem)
  return isSolid(sceneItem, pixel)
}
function touchedPixel(point, screenBox, sceneItem) {
  const widthSpan = screenBox.right - screenBox.left
  const heightSpan = screenBox.bottom - screenBox.top
  const across = ((point.x - screenBox.left) / widthSpan) * sceneItem.area.w
  const mirroredAcross = sceneItem.area.w - across
  const pixelX = sceneItem.mirrored ? mirroredAcross : across
  const pixelY = ((point.y - screenBox.top) / heightSpan) * sceneItem.area.h
  const pixel = { x: pixelX, y: pixelY }
  return pixel
}
