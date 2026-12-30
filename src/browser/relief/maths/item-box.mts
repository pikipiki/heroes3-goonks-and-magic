import { projectPoint } from './projection.mjs'

import type { ProjectedPoint, ScreenBox } from '../contracts/maths.types.mjs'
import type { CameraFrame, SceneItem } from '../contracts/relief.types.mjs'

export function itemBox(
  sceneItem: SceneItem,
  camera: CameraFrame,
): ScreenBox | undefined {
  const projected: ProjectedPoint = projectPoint(sceneItem.place, camera)

  if (projected.distance <= 0) {
    return undefined
  }

  const { area, scale } = sceneItem
  const { lens } = camera
  const factor = scale / (2 * projected.distance)
  const halfWidth = (area.w * factor * lens.x) / 2
  const height = area.h * factor * lens.y
  const leftEdge = projected.x - halfWidth
  const rightEdge = projected.x + halfWidth
  const bottomEdge = projected.y
  const topEdge = projected.y - height
  const distance = projected.distance

  return {
    left: leftEdge,
    right: rightEdge,
    top: topEdge,
    bottom: bottomEdge,
    distance,
  }
}
