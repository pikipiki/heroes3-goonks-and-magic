import { fitBattleDetail } from './battle-dual-geometry.mjs'
import { mapRelief } from './shown-map-relief.mjs'
const zoomLimits = { least: 0.5, most: 4 }
const portraitScale = { least: 0.8, most: 1.4, width: 320, height: 420 }
const followSpeed = 0.28
const scaleSpeed = 0.18
export const limitZoom = (zoom) =>
  Math.max(zoomLimits.least, Math.min(zoomLimits.most, zoom))
export function mapZoom({ width, height }, region, zoom, landscape) {
  const across = width / region.w
  const down = height / region.h
  const portrait = Math.min(
    portraitScale.most,
    Math.max(
      portraitScale.least,
      Math.min(width / portraitScale.width, height / portraitScale.height),
    ),
  )
  const scale = landscape ? Math.max(across, down) : portrait
  return mapRelief.zoomFor(zoom * scale, Math.min(across, down))
}
export function followTarget(camera, target, still) {
  if (!camera) return { ...target }
  const factor = still ? 1 : followSpeed
  camera.x += (target.x - camera.x) * factor
  camera.y += (target.y - camera.y) * factor
  return camera
}
export function createDetailCamera() {
  let shown = 1
  return ({ width, height }, focus, points, still) => {
    const next = fitBattleDetail(width, height, focus, points)
    shown += (next.scale - shown) * (still ? 1 : scaleSpeed)
    return fitBattleDetail(width, height, focus, points, shown)
  }
}
