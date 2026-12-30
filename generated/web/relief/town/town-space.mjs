export const PICTURE_WIDTH = 1024
export const PICTURE_HEIGHT = 1536
export const EYE_HEIGHT = 1446
export const HORIZON = 90
const MIDDLE = 512
export function distanceAt(foot) {
  return (EYE_HEIGHT * EYE_HEIGHT) / (foot - HORIZON)
}
export function placeInTown(point, distance) {
  const enlargement = distance / EYE_HEIGHT
  const across = (point.x - MIDDLE) * enlargement
  const upward = EYE_HEIGHT - (point.y - HORIZON) * enlargement
  return [across, upward, distance]
}
