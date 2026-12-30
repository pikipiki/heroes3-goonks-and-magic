import type { ScreenPoint, Vector } from '../contracts/relief.types.mjs'

export const PICTURE_WIDTH = 1024
export const PICTURE_HEIGHT = 1536
export const EYE_HEIGHT = 1446
export const HORIZON = 90
const MIDDLE = 512

export function distanceAt(foot: number): number {
  return (EYE_HEIGHT * EYE_HEIGHT) / (foot - HORIZON)
}

export function placeInTown(point: ScreenPoint, distance: number): Vector {
  const enlargement = distance / EYE_HEIGHT
  const across = (point.x - MIDDLE) * enlargement
  const upward = EYE_HEIGHT - (point.y - HORIZON) * enlargement

  return [across, upward, distance]
}
